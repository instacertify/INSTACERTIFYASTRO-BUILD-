<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('equipment_categories', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('slug')->unique();
            $table->string('summary', 400)->nullable();
            $table->text('intro')->nullable();
            $table->string('image')->nullable();
            $table->string('image_alt')->nullable();
            $table->string('status', 20)->default('published')->index();
            $table->timestamp('published_at')->nullable();
            $table->unsignedSmallInteger('sort')->default(0);
            $table->json('seo')->nullable();
            $table->timestamps();
        });

        Schema::create('equipment_brands', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('slug')->unique();
            $table->string('logo')->nullable();
            $table->string('website')->nullable();
            $table->boolean('authorised')->default(false);
            $table->boolean('is_published')->default(true);
            $table->unsignedSmallInteger('sort')->default(0);
            $table->timestamps();
        });

        Schema::create('equipment_instruments', function (Blueprint $table) {
            $table->id();
            $table->foreignId('equipment_category_id')->constrained('equipment_categories')->cascadeOnDelete();
            $table->foreignId('equipment_brand_id')->nullable()->constrained('equipment_brands')->nullOnDelete();
            $table->string('name');
            $table->string('slug');
            $table->string('subcategory', 120)->nullable();
            $table->string('manufacturer', 160)->nullable();
            $table->string('model_number', 120)->nullable()->index();
            $table->string('summary', 400)->nullable();
            $table->longText('description')->nullable();
            $table->json('features')->nullable();
            $table->json('specifications')->nullable();
            $table->json('applications')->nullable();
            $table->json('standards')->nullable();
            $table->json('images')->nullable();
            $table->json('documents')->nullable();
            $table->json('related_ids')->nullable();
            $table->string('product_type', 80)->nullable();
            $table->string('measurement_range', 120)->nullable();
            $table->string('industry', 120)->nullable();
            $table->string('availability', 40)->nullable();
            $table->boolean('featured')->default(false);
            $table->string('status', 20)->default('draft')->index();
            $table->timestamp('published_at')->nullable();
            $table->json('seo')->nullable();
            $table->json('internal')->nullable();
            $table->timestamps();
            $table->unique(['equipment_category_id', 'slug']);
        });

        Schema::create('equipment_enquiries', function (Blueprint $table) {
            $table->id();
            $table->uuid('uuid')->unique();
            $table->foreignId('equipment_instrument_id')->nullable()->constrained('equipment_instruments')->nullOnDelete();
            $table->foreignId('equipment_category_id')->nullable()->constrained('equipment_categories')->nullOnDelete();
            $table->string('product_name')->nullable();
            $table->string('model_number', 120)->nullable();
            $table->string('name', 120);
            $table->string('company', 160)->nullable();
            $table->string('email', 190)->nullable();
            $table->string('phone', 32)->nullable();
            $table->string('country', 64)->nullable();
            $table->string('delivery_location', 190)->nullable();
            $table->string('quantity', 40)->nullable();
            $table->text('requirements')->nullable();
            $table->string('attachment_path')->nullable();
            $table->string('attachment_name')->nullable();
            $table->string('source_page')->nullable();
            $table->boolean('consent')->default(false);
            $table->string('consent_version', 40)->nullable();
            $table->timestamp('consented_at')->nullable();
            $table->string('status', 20)->default('new')->index();
            $table->text('notes')->nullable();
            $table->string('ip', 45)->nullable();
            $table->string('user_agent', 500)->nullable();
            $table->timestamps();
        });

        $now = now();
        foreach ([
            ['Mechanical Testing', 'Machines and fixtures for strength, hardness, impact and related mechanical checks.'],
            ['Electrical Testing', 'Instruments for electrical safety, insulation, power quality and related measurements.'],
            ['Electronics Testing', 'Benches and analysers used to verify electronic products and assemblies.'],
            ['RF & EMC Testing', 'Equipment for radio, wireless and electromagnetic compatibility work.'],
            ['Environmental Testing', 'Chambers and systems for temperature, humidity, dust, water and similar conditions.'],
            ['Reliability Testing', 'Systems used to assess durability, life and failure behaviour of products.'],
            ['Chemical Testing', 'Instruments for chemical analysis, composition and laboratory chemistry.'],
            ['Analytical Instruments', 'Laboratory analysers for identification, quantification and sample characterisation.'],
            ['Dimensional Measurement', 'Tools and systems for size, geometry and precision measurement.'],
            ['Calibration Equipment', 'References and calibrators used to check measuring instruments.'],
            ['Material Testing', 'Equipment for metals, polymers, composites and other material properties.'],
            ['Packaging Testing', 'Machines for package strength, seal, drop, vibration and transit checks.'],
            ['Thermal Testing', 'Instruments for heat flow, thermal conductivity and temperature performance.'],
            ['Acoustic & Vibration', 'Meters and shakers for sound, noise and vibration measurement.'],
            ['Civil Testing', 'Equipment for construction materials, concrete, soil and site testing.'],
            ['Laboratory Equipment', 'General laboratory instruments and supporting apparatus.'],
        ] as $index => [$name, $summary]) {
            DB::table('equipment_categories')->insert([
                'name' => $name,
                'slug' => Str::slug($name),
                'summary' => $summary,
                'intro' => $summary.' Instacertify helps laboratories, manufacturers and testing facilities identify and source suitable instruments from domestic and international suppliers. Pricing is provided on request.',
                'status' => 'published',
                'published_at' => $now,
                'sort' => $index + 1,
                'created_at' => $now,
                'updated_at' => $now,
            ]);
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('equipment_enquiries');
        Schema::dropIfExists('equipment_instruments');
        Schema::dropIfExists('equipment_brands');
        Schema::dropIfExists('equipment_categories');
    }
};
