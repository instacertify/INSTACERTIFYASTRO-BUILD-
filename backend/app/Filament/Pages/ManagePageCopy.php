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
        return 'Headings, introductions, buttons and shared labels across the public pages. Leave a field empty to use the wording shown in grey. The body of each service, article and industry page is edited in its own list.';
    }

    public function mount(): void
    {
        $this->form->fill(['pageCopy' => PageCopy::forForm()]);
    }

    public function form(Schema $schema): Schema
    {
        return $schema->statePath('data')->components([
            Tabs::make()->persistTabInQueryString()->tabs([
                $this->tab('Across the site', 'chrome', 'Buttons and labels that appear on many pages: the mobile bar, footer, landing pages and the skip link. {name}, {phone}, {title} and {year} are filled in.', [
                    'skipToContent' => ['Skip to content link', 40],
                    'mobileCall' => ['Mobile bar: Call', 20],
                    'mobileWhatsapp' => ['Mobile bar: WhatsApp', 20],
                    'mobileQuote' => ['Mobile bar: quote button', 30],
                    'whatsappMessage' => ['WhatsApp prefilled message', 160, true],
                    'whatsappAria' => ['WhatsApp button label for screen readers', 40],
                    'footerContact' => ['Footer contact heading ({name})', 40],
                    'footerConnect' => ['Footer social heading ({name})', 40],
                    'footerPay' => ['Footer pay button', 30],
                    'footerContactButton' => ['Footer contact button', 30],
                    'footerBackToTop' => ['Back to top', 30],
                    'footerDisclaimer' => ['Footer disclaimer', 400, true],
                    'cookieSettings' => ['Cookie settings button', 40],
                    'reviewedBy' => ['Reviewed by', 30],
                    'reviewedOn' => ['Word before the review date', 10],
                    'landingWhatsapp' => ['Landing page WhatsApp button', 40],
                    'landingLearnMore' => ['Landing page card link', 30],
                    'landingWhatsappShort' => ['Landing page short WhatsApp button', 20],
                    'landingClients' => ['Landing page testimonials heading', 40],
                    'landingCall' => ['Landing page call button ({phone})', 40],
                    'landingFinal' => ['Landing page closing heading ({title})', 60],
                    'landingWhatsappMessage' => ['Landing page WhatsApp message ({title})', 120],
                    'landingAbout' => ['Landing footer: About us', 30],
                    'landingPrivacy' => ['Landing footer: Privacy policy', 40],
                    'landingTerms' => ['Landing footer: Terms of service', 40],
                    'landingRefund' => ['Landing footer: Refund policy', 40],
                    'landingCookie' => ['Landing footer: Cookie policy', 40],
                    'landingData' => ['Landing footer: Data protection', 40],
                    'landingCopyright' => ['Landing footer copyright ({year})', 60],
                    'landingQuote' => ['Landing header quote button', 30],
                    'landingMenuQuote' => ['Landing menu quote button', 40],
                    'landingMenu' => ['Landing menu button', 20],
                    'logoHome' => ['Logo link label ({name})', 40],
                ]),
                $this->tab('Service pages', 'service', 'Shared labels on each certification, testing and registration page. A page can still set its own section headings. {name} and {title} are filled in.', [
                    'tabOverview' => ['Overview tab', 20],
                    'tabDocuments' => ['Documents tab', 20],
                    'tabProcess' => ['Process tab', 20],
                    'tabProducts' => ['Products tab', 20],
                    'tabCost' => ['Cost tab', 20],
                    'tabValidity' => ['Validity tab', 20],
                    'tabFaqs' => ['FAQs tab', 20],
                    'onThisPage' => ['Tabs label for screen readers', 40],
                    'updated' => ['Updated label', 20],
                    'howWorks' => ['Hero steps name for screen readers ({name})', 60],
                    'eachStep' => ['Each step explained link', 40],
                    'overview' => ['Overview heading ({title})', 60],
                    'whatWeDo' => ['What we do heading', 40],
                    'documents' => ['Documents heading', 40],
                    'steps' => ['Procedure heading ({title})', 60],
                    'timeline' => ['Timeline heading', 40],
                    'howWeHandle' => ['How we handle heading ({title})', 60],
                    'costs' => ['Cost heading', 40],
                    'quoteLine' => ['Line under the cost list', 200, true],
                    'requestQuote' => ['Request a quote button', 40],
                    'validity' => ['Validity heading', 40],
                    'faqs' => ['FAQ heading', 50],
                    'reviewedBy' => ['Reviewed by label', 30],
                    'lastReviewed' => ['Last reviewed label', 40],
                    'related' => ['Related services heading', 40],
                    'clientsSay' => ['Testimonials heading', 40],
                    'whoNeeds' => ['Fallback heading for registrations ({title})', 60],
                    'productsCovered' => ['Fallback heading for products ({title})', 60],
                    'whoNeedsText' => ['Fallback text for registrations ({title})', 400, true],
                    'productsCoveredText' => ['Fallback text for products ({title})', 400, true],
                    'checkApplies' => ['Registration fallback link', 50],
                    'checkCovered' => ['Product fallback link', 50],
                ]),
                $this->tab('Article pages', 'article', 'Labels on each blog, news, audit and update page. {name} and {count} are filled in.', [
                    'by' => ['By', 10],
                    'published' => ['Published', 20],
                    'updated' => ['Updated', 20],
                    'minRead' => ['Reading time ({count})', 30],
                    'moreOn' => ['More on this topic ({name})', 40],
                    'notification' => ['Notification label', 30],
                    'effectiveDate' => ['Effective date label', 30],
                    'governmentSource' => ['Government source label', 40],
                    'affectedProducts' => ['Affected products label', 40],
                    'technical' => ['Technical explanation heading', 40],
                    'relatedServices' => ['Related services heading', 40],
                    'faqs' => ['FAQ heading', 50],
                    'writtenBy' => ['Written by', 20],
                    'keepReading' => ['Keep reading heading', 30],
                    'reviewedBy' => ['Reviewed by', 30],
                ]),
                $this->tab('Standard pages', 'standard', 'Labels on each product standard page. {count}, {title}, {number} and fee amounts are filled in.', [
                    'library' => ['Breadcrumb name', 40],
                    'updated' => ['Updated label', 20],
                    'getFreeQuote' => ['Quote jump link', 40],
                    'isNumber' => ['IS number column', 20],
                    'product' => ['Product column', 20],
                    'status' => ['Status column', 20],
                    'testingCost' => ['Testing cost column', 30],
                    'replaces' => ['Replaces line ({number})', 40],
                    'hsn' => ['HSN line ({code})', 30],
                    'labs' => ['One lab', 20],
                    'labsPlural' => ['Several labs ({count})', 20],
                    'legalOrder' => ['Legal order label', 30],
                    'unitRate' => ['Unit rate label', 20],
                    'otherCharges' => ['Other BIS charges label', 40],
                    'otherChargesText' => ['Other BIS charges text', 200, true],
                    'foreign' => ['Foreign manufacturers label', 40],
                    'detailedQuote' => ['Detailed quote link', 40],
                    'consultingFee' => ['Consulting fee label', 40],
                    'keyFacts' => ['Key facts heading', 30],
                    'priceNote' => ['Price note', 200, true],
                    'askUs' => ['Ask us link', 20],
                    'priceNoteTail' => ['Words after Ask us', 40],
                    'commonQuestions' => ['FAQ heading', 40],
                    'relatedProducts' => ['Related products heading', 40],
                    'seeAll' => ['See all link ({count}, {title})', 60],
                    'productsCovered' => ['Products covered heading', 40],
                    'bisFee' => ['BIS fee label', 20],
                    'markingFee' => ['Marking fee label', 50],
                    'feeHintCrs' => ['BIS fee hint', 60],
                    'feeHintIsi' => ['Marking fee hint', 40],
                    'testingHintLabs' => ['Testing hint with several labs ({count})', 50],
                    'testingHintOne' => ['Testing hint with one lab', 40],
                    'testingHintNabl' => ['Testing hint from a recorded fact', 50],
                    'beeBrand' => ['BEE brand registration label', 40],
                    'beeRegistration' => ['BEE registration label', 40],
                    'msmeHint' => ['MSME hint', 40],
                    'eachModel' => ['Each model hint ({low}, {high})', 50],
                    'hsnCodes' => ['HSN codes label', 20],
                    'hsnCode' => ['HSN code label', 20],
                    'hsnHint' => ['HSN hint', 50],
                    'jumpProducts' => ['Jump: Products', 20],
                    'jumpFee' => ['Jump: fee', 20],
                    'jumpFacts' => ['Jump: Key facts', 20],
                    'jumpQuestions' => ['Jump: Questions', 20],
                    'jumpRelated' => ['Jump: Related', 20],
                    'feeHeadingCrs' => ['CRS fee heading', 40],
                    'feeHeadingIsi' => ['ISI fee heading', 50],
                    'feeIntroCrs' => ['CRS fee introduction', 200, true],
                    'feeIntroIsi' => ['ISI fee introduction', 300, true],
                    'firms' => ['Firm size label ({label})', 30],
                    'largeMedium' => ['Large and medium firms', 40],
                ]),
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
                $this->tab('Standards', 'standards', 'The /resources/standards library. Each standard category keeps its own title. {count} and fee amounts are filled in.', [
                    'heading' => ['Page heading', 90],
                    'intro' => ['Introduction', 300, true],
                    'searchPlaceholder' => ['Example in the search field', 80],
                    'categorySearch' => ['Search field on a category page', 80],
                    'allSectors' => ['All sectors', 30],
                    'sectors' => ['Sectors heading', 20],
                    'otherSections' => ['Other sections heading', 30],
                    'allStandards' => ['All standards link', 30],
                    'chooseType' => ['Choose a type heading', 40],
                    'upcomingRules' => ['Upcoming rules heading', 50],
                    'upcomingRulesIntro' => ['Upcoming rules introduction', 120, true],
                    'product' => ['Product column', 20],
                    'status' => ['Status column', 20],
                    'testingFrom' => ['Testing from column', 30],
                    'noProduct' => ['When nothing matches', 40],
                    'askTeam' => ['Ask our team link', 30],
                    'askTeamTail' => ['Words after that link', 80],
                    'askTeamShort' => ['Shorter words after that link', 80],
                    'alsoSee' => ['Also see', 20],
                    'productsCount' => ['Product count ({count})', 40],
                    'comingSoon' => ['Coming soon count ({count})', 40],
                    'moreResults' => ['More search results ({count})', 80],
                    'searchLive' => ['Search live text ({count})', 80],
                    'searchEmpty' => ['Search empty text', 40],
                    'feeNoteCrs' => ['CRS fee note', 120, true],
                    'feeNoteIsi' => ['ISI fee note', 300, true],
                    'testingFromNote' => ['Testing from note', 80],
                    'pricesGuide' => ['Prices are a guide', 80],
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
                $this->tab('Industry pages', 'industry', 'Shared labels on each industry page. {name} is replaced with the industry name.', [
                    'heading' => ['Industry page heading', 80],
                    'certificationFor' => ['Certification heading ({name})', 60],
                    'testingFor' => ['Testing heading ({name})', 60],
                    'certificationFallback' => ['Certification introduction when the page has none ({name})', 200, true],
                    'certificationOrder' => ['Line after the certification introduction', 80],
                    'testingFallback' => ['Testing introduction when the page has none ({name})', 200, true],
                    'testsByProduct' => ['Tests by product type', 50],
                    'onRequest' => ['On request', 20],
                    'test' => ['One test', 10],
                    'tests' => ['Several tests', 10],
                    'certificationPages' => ['Certification pager label', 40],
                    'testingPages' => ['Testing pager label', 40],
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
