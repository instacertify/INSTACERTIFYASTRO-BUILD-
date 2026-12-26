<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreEquipmentEnquiryRequest;
use App\Http\Resources\EquipmentCategoryResource;
use App\Http\Resources\EquipmentInstrumentResource;
use App\Jobs\ProcessNewLead;
use App\Models\EquipmentBrand;
use App\Models\EquipmentCategory;
use App\Models\EquipmentEnquiry;
use App\Models\EquipmentInstrument;
use App\Models\Lead;
use App\Notifications\NewEquipmentEnquiry;
use App\Support\EquipmentCatalogue;
use App\Support\Images;
use App\Support\MailSettings;
use App\Support\Privacy;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Throwable;

class EquipmentController extends Controller
{
    public function index(): JsonResponse
    {
        abort_unless(EquipmentCatalogue::enabled(), 404);

        $categories = EquipmentCategory::published()->orderBy('sort')->orderBy('name')
            ->withCount(['instruments as instruments_count' => fn ($q) => $q->published()])
            ->get();

        $instruments = EquipmentInstrument::published()->with(['category', 'brand'])->orderBy('name')->get();

        return response()->json([
            'data' => [
                'enabled' => true,
                'categories' => EquipmentCategoryResource::collection($categories)->resolve(),
                'instruments' => EquipmentInstrumentResource::collection($instruments)->resolve(),
                'brands' => EquipmentBrand::published()->where('authorised', true)->orderBy('sort')->orderBy('name')->get()
                    ->map(fn (EquipmentBrand $brand) => [
                        'name' => $brand->name,
                        'slug' => $brand->slug,
                        'logo' => Images::url($brand->logo),
                    ])->all(),
                ...EquipmentCatalogue::forApi(),
            ],
        ]);
    }

    public function category(string $slug): EquipmentCategoryResource
    {
        abort_unless(EquipmentCatalogue::enabled(), 404);

        return new EquipmentCategoryResource(
            EquipmentCategory::published()->where('slug', $slug)
                ->withCount(['instruments as instruments_count' => fn ($q) => $q->published()])
                ->firstOrFail()
        );
    }

    public function instrument(string $category, string $slug): EquipmentInstrumentResource
    {
        abort_unless(EquipmentCatalogue::enabled(), 404);

        $instrument = EquipmentInstrument::published()->with(['category', 'brand'])
            ->where('slug', $slug)
            ->whereHas('category', fn ($q) => $q->published()->where('slug', $category))
            ->firstOrFail();

        return new EquipmentInstrumentResource($instrument);
    }

    public function enquire(StoreEquipmentEnquiryRequest $request): JsonResponse
    {
        abort_unless(EquipmentCatalogue::enabled(), 404);

        $instrument = null;
        if ($request->filled('instrument_slug') && $request->filled('category_slug')) {
            $instrument = EquipmentInstrument::published()->with('category')
                ->where('slug', $request->string('instrument_slug'))
                ->whereHas('category', fn ($q) => $q->where('slug', $request->string('category_slug')))
                ->first();
        }

        $category = $instrument?->category;
        if (! $category && $request->filled('category_slug')) {
            $category = EquipmentCategory::published()->where('slug', $request->string('category_slug')->toString())->first();
        }

        $path = null;
        $name = null;
        if ($file = $request->file('attachment')) {
            $extension = $file->guessExtension() ?: strtolower($file->getClientOriginalExtension());
            $path = $file->storeAs('equipment-enquiries/'.now()->format('Y/m'), Str::uuid().'.'.$extension, 'local');
            if ($path === false) {
                return response()->json(['message' => 'We could not save your attachment. Please try again in a minute.'], 503);
            }
            $name = Str::limit($file->getClientOriginalName(), 180, '');
        }

        try {
            [$enquiry, $lead] = DB::transaction(function () use ($request, $instrument, $category, $path, $name) {
                $enquiry = EquipmentEnquiry::create([
                    ...Arr::except($request->validated(), ['website', 'attachment', 'instrument_slug', 'category_slug', ...array_keys(StoreEquipmentEnquiryRequest::ATTRIBUTION_LIMITS)]),
                    'equipment_instrument_id' => $instrument?->id,
                    'equipment_category_id' => $category?->id,
                    'product_name' => $instrument?->name ?: $request->input('product_name'),
                    'model_number' => $instrument?->model_number ?: $request->input('model_number'),
                    'attachment_path' => $path,
                    'attachment_name' => $name,
                    'consent' => true,
                    'consent_version' => Privacy::version(),
                    'consented_at' => now(),
                    'ip' => $request->ip(),
                    'user_agent' => Str::limit((string) $request->userAgent(), 490, ''),
                ]);

                $lead = Lead::create([
                    'type' => 'quote',
                    'status' => 'new',
                    'name' => $enquiry->name,
                    'email' => $enquiry->email,
                    'phone' => $enquiry->phone,
                    'company' => $enquiry->company,
                    'country' => $enquiry->country,
                    'requirement' => 'testing',
                    'product' => $enquiry->product_name,
                    'message' => collect([
                        ! $instrument && $category ? 'Category: '.$category->name : null,
                        $enquiry->model_number ? 'Model: '.$enquiry->model_number : null,
                        $enquiry->quantity ? 'Quantity: '.$enquiry->quantity : null,
                        $enquiry->delivery_location ? 'Delivery: '.$enquiry->delivery_location : null,
                        $enquiry->requirements,
                        'Equipment enquiry '.$enquiry->uuid,
                    ])->filter()->implode("\n"),
                    'source_page' => $enquiry->source_page,
                    ...Arr::only($request->validated(), array_keys(StoreEquipmentEnquiryRequest::ATTRIBUTION_LIMITS)),
                    'consent' => true,
                    'consent_version' => Privacy::version(),
                    'consented_at' => now(),
                    'ip' => $request->ip(),
                    'user_agent' => Str::limit((string) $request->userAgent(), 490, ''),
                ]);

                return [$enquiry, $lead];
            });
        } catch (Throwable $e) {
            if ($path) {
                rescue(fn () => Storage::disk('local')->delete($path));
            }
            throw $e;
        }

        rescue(function () use ($enquiry) {
            if ($recipients = MailSettings::leadRecipients()) {
                Notification::route('mail', $recipients)->notify(new NewEquipmentEnquiry($enquiry));
            }
        });
        rescue(function () use ($lead) {
            ProcessNewLead::dispatch($lead);
        });

        return response()->json([
            'data' => [
                'id' => $enquiry->uuid,
                'message' => 'Thanks. Your equipment enquiry has been received. A specialist will contact you with a quotation.',
            ],
        ], 201);
    }

    public function instruments(Request $request): AnonymousResourceCollection
    {
        abort_unless(EquipmentCatalogue::enabled(), 404);

        $query = EquipmentInstrument::published()->with(['category', 'brand']);
        if ($request->filled('category')) {
            $query->whereHas('category', fn ($q) => $q->where('slug', $request->string('category')));
        }

        return EquipmentInstrumentResource::collection($query->orderBy('name')->get());
    }
}
