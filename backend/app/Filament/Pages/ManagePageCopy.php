<?php

namespace App\Filament\Pages;

use App\Models\Setting;
use App\Support\PageCopy;
use BackedEnum;
use Filament\Actions\Action;
use Filament\Forms\Components\Textarea;
use Filament\Forms\Components\TextInput;
use Filament\Notifications\Notification;
use Filament\Pages\Page;
use Filament\Schemas\Components\Actions;
use Filament\Schemas\Components\EmbeddedSchema;
use Filament\Schemas\Components\Form;
use Filament\Schemas\Components\Tabs;
use Filament\Schemas\Components\Tabs\Tab;
use Filament\Schemas\Components\Text;
use Filament\Schemas\Schema;
use Filament\Support\Icons\Heroicon;
use UnitEnum;

/**
 * @property-read Schema $form
 */
class ManagePageCopy extends Page
{
    protected static string|BackedEnum|null $navigationIcon = Heroicon::OutlinedDocumentText;

    protected static string|UnitEnum|null $navigationGroup = 'Website';

    protected static ?string $navigationLabel = 'Page wording';

    protected static ?string $title = 'Page wording';

    protected static ?string $slug = 'page-wording';

    protected static ?int $navigationSort = -5;

    /** @var array<string, mixed> */
    public ?array $data = [];

    public static function canAccess(): bool
    {
        return auth()->user()?->canManageContent() ?? false;
    }

    public function getSubheading(): ?string
    {
        return 'Headings, introductions and listing titles on the public pages. Leave a field empty to use the wording shown in grey. Service, article and industry pages themselves are edited in their own lists.';
    }

    public function mount(): void
    {
        $this->form->fill(['pageCopy' => PageCopy::forForm()]);
    }

    public function form(Schema $schema): Schema
    {
        return $schema->statePath('data')->components([
            Tabs::make()->persistTabInQueryString()->tabs([
                $this->tab('FAQ', 'faq', 'The /faq page.', [
                    'heading' => ['Page heading', 90],
                    'intro' => ['Introduction', 400, true],
                    'stillQuestion' => ['Line under the questions', 80],
                    'sendDetails' => ['Contact link', 60],
                    'orCall' => ['Words before the phone number', 20],
                    'categoryGeneral' => ['General group heading', 60],
                    'categoryCertification' => ['Certification group heading', 60],
                    'categoryTesting' => ['Testing group heading', 60],
                    'categoryServices' => ['Services group heading', 60],
                    'seoTitle' => ['Page title', 70],
                    'seoDescription' => ['Meta description', 170, true],
                ]),
                $this->tab('Services', 'services', 'The /services page. {count} is replaced with the number of services.', [
                    'heading' => ['Page heading', 90],
                    'intro' => ['Introduction', 300, true],
                    'searchPlaceholder' => ['Example in the search field', 80],
                    'allFilter' => ['"All" filter', 20],
                    'browseCategory' => ['Category link', 40],
                    'noResults' => ['When nothing matches', 80],
                    'tellProduct' => ['Contact link when nothing matches', 40],
                    'noResultsTail' => ['Words after that link', 80],
                    'seoTitle' => ['Page title', 70],
                    'seoDescription' => ['Meta description', 170, true],
                ]),
                $this->tab('Industries', 'industries', 'The /industries page.', [
                    'heading' => ['Page heading', 90],
                    'intro' => ['Introduction', 300, true],
                    'certification' => ['Certification button', 30],
                    'testing' => ['Testing button', 30],
                    'ctaTitle' => ['Bottom box heading', 80],
                    'ctaText' => ['Bottom box text', 300, true],
                    'seoTitle' => ['Page title', 70],
                    'seoDescription' => ['Meta description', 170, true],
                ]),
                $this->tab('Listings', 'listings', 'Category pages such as /certification and /certification/india. Paths stay the same.', [
                    'certificationTitle' => ['All certifications heading', 90],
                    'certificationDescription' => ['All certifications introduction', 300, true],
                    'testingTitle' => ['Testing listing heading', 90],
                    'testingDescription' => ['Testing listing introduction', 300, true],
                    'registrationTitle' => ['Registrations heading', 90],
                    'registrationDescription' => ['Registrations introduction', 300, true],
                    'qualityTitle' => ['Quality heading', 90],
                    'qualityDescription' => ['Quality introduction', 300, true],
                    'indiaLabel' => ['India label', 40],
                    'indiaTitle' => ['India page heading', 90],
                    'indiaBlurb' => ['India introduction', 300, true],
                    'emeaLabel' => ['Europe & Middle East label', 40],
                    'emeaTitle' => ['Europe & Middle East heading', 90],
                    'emeaBlurb' => ['Europe & Middle East introduction', 300, true],
                    'asiaLabel' => ['Asia label', 40],
                    'asiaTitle' => ['Asia heading', 90],
                    'asiaBlurb' => ['Asia introduction', 300, true],
                    'americasLabel' => ['Americas label', 40],
                    'americasTitle' => ['Americas heading', 90],
                    'americasBlurb' => ['Americas introduction', 300, true],
                    'globalLabel' => ['Global label', 40],
                    'globalTitle' => ['Global heading', 90],
                    'globalBlurb' => ['Global introduction', 300, true],
                    'environmentLabel' => ['EPR & environment label', 40],
                    'environmentBlurb' => ['EPR & environment introduction', 300, true],
                    'importExportLabel' => ['Import & export label', 40],
                    'importExportBlurb' => ['Import & export introduction', 300, true],
                    'businessLicensesLabel' => ['Business licences label', 40],
                    'businessLicensesBlurb' => ['Business licences introduction', 300, true],
                    'manpowerLabel' => ['Manpower & labour label', 40],
                    'manpowerBlurb' => ['Manpower & labour introduction', 300, true],
                    'factoriesLabel' => ['Factories & building label', 40],
                    'factoriesBlurb' => ['Factories & building introduction', 300, true],
                    'othersLabel' => ['Other solutions label', 40],
                    'othersBlurb' => ['Other solutions introduction', 300, true],
                ]),
                $this->tab('Service types', 'kinds', 'Short names used on service cards, the services page and the sitemap.', [
                    'certificationLabel' => ['Certifications heading', 40],
                    'certificationShort' => ['Certification card label', 30],
                    'testingLabel' => ['Product testing heading', 40],
                    'testingShort' => ['Testing card label', 30],
                    'registrationLabel' => ['Registrations heading', 50],
                    'registrationShort' => ['Registration card label', 30],
                    'qualityLabel' => ['Quality heading', 40],
                    'qualityShort' => ['Quality card label', 30],
                ]),
                $this->tab('Resources', 'resources', 'The /resources hub, plus the names of blogs, news, audits and updates.', [
                    'heading' => ['Page heading', 90],
                    'intro' => ['Introduction', 300, true],
                    'eventsTitle' => ['Events card heading', 60],
                    'eventsText' => ['Events card text', 200, true],
                    'eventsAction' => ['Events card button', 40],
                    'standardsTitle' => ['Standards card heading', 60],
                    'standardsText' => ['Standards card text', 200, true],
                    'standardsAction' => ['Standards card button', 40],
                    'read' => ['Empty card button', 20],
                    'article' => ['Singular article', 20],
                    'articles' => ['Plural articles', 20],
                    'latest' => ['Latest heading ({title})', 40],
                    'viewAll' => ['View all link', 20],
                    'seoTitle' => ['Page title', 70],
                    'seoDescription' => ['Meta description', 170, true],
                ]),
                $this->tab('Articles', 'posts', 'Names and introductions of the blog, news, audit and update lists.', [
                    'blogPlural' => ['Blogs heading', 40],
                    'blogLabel' => ['Blog label', 20],
                    'blogBlurb' => ['Blogs introduction', 200, true],
                    'blogSeoTitle' => ['Blogs page title', 70],
                    'newsPlural' => ['News heading', 40],
                    'newsLabel' => ['News label', 20],
                    'newsBlurb' => ['News introduction', 200, true],
                    'newsSeoTitle' => ['News page title', 70],
                    'auditPlural' => ['Audits heading', 40],
                    'auditLabel' => ['Audit label', 20],
                    'auditBlurb' => ['Audits introduction', 200, true],
                    'auditSeoTitle' => ['Audits page title', 70],
                    'updatePlural' => ['Updates heading', 40],
                    'updateLabel' => ['Update label', 20],
                    'updateBlurb' => ['Updates introduction', 200, true],
                    'updateSeoTitle' => ['Updates page title', 70],
                ]),
                $this->tab('Events', 'events', 'The /resources/events page.', [
                    'heading' => ['Page heading', 90],
                    'intro' => ['Introduction', 400, true],
                    'searchPlaceholder' => ['Example in the search field', 60],
                    'upcoming' => ['Upcoming jump', 20],
                    'seoTitle' => ['Page title', 70],
                    'seoDescription' => ['Meta description', 170, true],
                ]),
                $this->tab('Standards', 'standards', 'The /resources/standards library. Each standard category keeps its own title.', [
                    'heading' => ['Page heading', 90],
                    'intro' => ['Introduction', 300, true],
                    'searchPlaceholder' => ['Example in the search field', 80],
                    'seoTitle' => ['Page title', 80],
                ]),
                $this->tab('Search', 'search', 'The /search page.', [
                    'heading' => ['Page heading', 40],
                    'intro' => ['Introduction', 200, true],
                    'hint' => ['Hint before a search', 200, true],
                    'loading' => ['While searching', 40],
                    'unavailable' => ['When search cannot load', 120],
                    'emptyTitle' => ['When nothing matches', 120],
                    'emptyText' => ['Text under that heading', 300, true],
                    'emptyButton' => ['Button when nothing matches', 60],
                    'seoTitle' => ['Page title', 70],
                    'seoDescription' => ['Meta description', 170, true],
                ]),
                $this->tab('Not found', 'notFound', 'The 404 page.', [
                    'heading' => ['Page heading', 90],
                    'intro' => ['Introduction', 300, true],
                    'home' => ['Home link', 20],
                    'contact' => ['Contact link', 30],
                    'seoTitle' => ['Page title', 70],
                    'seoDescription' => ['Meta description', 170, true],
                ]),
                $this->tab('Sitemap', 'sitemap', 'The /sitemap and /html-sitemap pages. {count} is replaced with the number of links.', [
                    'heading' => ['Page heading', 90],
                    'seoTitle' => ['/sitemap page title', 80],
                    'seoDescription' => ['/sitemap meta description', 200, true],
                    'htmlSeoTitle' => ['/html-sitemap page title', 80],
                    'htmlSeoDescription' => ['/html-sitemap meta description', 200, true],
                ]),
                $this->tab('Careers', 'careers', 'Wording around the careers page. The heading, introduction and perks are in Site settings → Careers page. {count} is replaced with the number of open roles.', [
                    'seeOpen' => ['See open positions button', 50],
                    'sendCv' => ['Send CV button', 40],
                    'whyHeading' => ['Perks heading', 40],
                    'openHeading' => ['Open positions heading', 40],
                    'allFilter' => ['"All" filter', 20],
                    'viewApply' => ['Vacancy button', 30],
                    'emptyTitle' => ['When no roles are open', 60],
                    'emptyWithCv' => ['Empty text when CVs are accepted', 200, true],
                    'emptyNoCv' => ['Empty text when CVs are closed', 80],
                    'applyHeading' => ['General application heading', 60],
                    'applyText' => ['General application text', 300, true],
                    'applyPoint1' => ['First point', 120],
                    'applyPoint2' => ['Second point', 120],
                    'applyPoint3' => ['Third point', 120],
                    'formTitle' => ['Form heading', 40],
                    'formSubtitle' => ['Form line under the heading', 80],
                    'seoTitleOpen' => ['Page title when roles are open', 80],
                    'seoTitleEmpty' => ['Page title when none are open', 80],
                    'seoDescriptionOpen' => ['Meta description when roles are open', 200, true],
                    'seoDescriptionEmpty' => ['Meta description when none are open', 200, true],
                ]),
                $this->tab('Industry pages', 'industry', 'The heading on each industry page. {name} is replaced with the industry name.', [
                    'heading' => ['Industry page heading', 80],
                ]),
                $this->tab('Testing pages', 'testing', 'The product testing overview and each industry testing page. {label} and {blurb} come from the industry.', [
                    'overviewTitle' => ['Overview heading', 80],
                    'overviewDescription' => ['Overview introduction', 400, true],
                    'named' => ['Industry testing heading ({label})', 40],
                    'categoryDescription' => ['Industry testing introduction', 300, true],
                ]),
                $this->tab('Payments', 'pay', 'Extra lines on /pay. The heading and introduction are in Settings → Payments. {gateway} and {name} are filled in.', [
                    'seoDescription' => ['Meta description', 170, true],
                    'pointGateway' => ['Checkout line when a gateway is set', 200, true],
                    'pointFallback' => ['Checkout line when none is named', 80],
                    'pointMethods' => ['Payment methods line', 120],
                    'pointReference' => ['Payment reference line', 160],
                ]),
            ]),
        ]);
    }

    public function content(Schema $schema): Schema
    {
        return $schema->components([
            Form::make([EmbeddedSchema::make('form')])
                ->id('form')
                ->livewireSubmitHandler('save')
                ->footer([
                    Actions::make([
                        Action::make('save')->label('Save page wording')->submit('save')->keyBindings(['mod+s']),
                    ])->sticky(),
                ]),
        ]);
    }

    public function save(): void
    {
        $state = $this->form->getState();
        $copy = $state['pageCopy'] ?? [];
        $setting = Setting::firstOrNew(['key' => 'site']);
        $site = $setting->value ?? [];
        $saved = $site['pageCopy'] ?? [];
        foreach ($copy as $box => $fields) {
            if (is_array($fields)) {
                $saved[$box] = [...($saved[$box] ?? []), ...$fields];
            }
        }
        $setting->value = [...$site, 'pageCopy' => $saved];
        $setting->save();

        Notification::make()->success()->title('Page wording saved')->body('The website starts updating in a few seconds.')->send();
    }

    /**
     * @param  array<string, array{0: string, 1: int, 2?: bool}>  $fields
     */
    private function tab(string $label, string $box, string $help, array $fields): Tab
    {
        $schema = [Text::make($help)];
        foreach ($fields as $key => $field) {
            $schema[] = ($field[2] ?? false)
                ? Textarea::make($key)->label($field[0])->rows(2)->placeholder(PageCopy::default($box, $key))->maxLength($field[1])
                : TextInput::make($key)->label($field[0])->placeholder(PageCopy::default($box, $key))->maxLength($field[1]);
        }

        return Tab::make($label)->statePath("pageCopy.{$box}")->schema($schema);
    }
}
