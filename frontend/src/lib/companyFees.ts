import { parse, renderSync } from 'ultrahtml';
import { decodeHTML } from 'entities';

type N = { type: number; name?: string; value?: string; attributes: Record<string, string>; children?: N[]; parent?: N };

const FEE = String.raw`(?:fees?|charges?|pricing|prices?|costs?|commission|commissions|markup|remuneration)`;
const MOD = String.raw`(?:own|fixed|flat|transparent|professional|consulting|consultancy|consultation|consultants?|service|services|coordination|documentation|handling|advisory|agency|agent|standard|total|current|usual|separate|additional|comprehensive|expert|management|filing|compliance|representative|competitive|affordable|low|minimal)`;
const SEP = String.raw`(?:\s*(?:/|&|and|or|-)\s*|\s+)`;

const CONSULTING = String.raw`(?:consult(?:ing|ancy|ants?|ation)|professional|advisory|agency|agents?)`;
const COMPANY_FEE = new RegExp([
  String.raw`\b(?:our|my)\s+(?:${MOD}${SEP}){0,4}${FEE}\b`,
  String.raw`\binstacertify(?:[’']s)?\s+(?:${MOD}${SEP}){0,4}${FEE}\b`,
  String.raw`\b${CONSULTING}(?:${SEP}${MOD}){0,3}\s+(?:fees?|charges?|pricing|prices?|costs?|commission)\b`,
  String.raw`\b(?:we|instacertify)\s+(?:(?:do|does|will|also|only|never|not|usually|may|don[’']t)\s+){0,3}(?:charge|charges)\b`,
  String.raw`\b(?:fees?|charges?|payments?)\s+(?:(?:charged|set|levied|paid|payable)\s+)?(?:by|from|to|of)\s+(?:us|instacertify)\b`,
  String.raw`\b(?:pay|pays|paid|paying)\s+(?:to\s+)?(?:us|instacertify)\b`,
  String.raw`\binstacertify(?:[’']s)?\s+packages?\s+(?:start|starts|cost|costs)\b`,
  String.raw`\binstacertify\s+(?:offers|provides)\s+(?:transparent|tiered|competitive|affordable)[^.!?]{0,30}\bpricing\b`,
  String.raw`\bwe\s+quote\s+ours\b`,
  String.raw`\b(?:agents?|consultants?)(?:\s+or\s+(?:agents?|consultants?))?\s+(?:will\s+|may\s+)?charge\b`,
  String.raw`\bconsult(?:ing|ancy)\s+services\s+(?:typically\s+)?(?:start|starts|cost|costs)\b`,
  String.raw`\b(?:fees?|charges?|pricing|prices?)\s+(?:of|for)\s+(?:our|instacertify(?:[’']s)?)\s+(?:services?|consultancy|consulting|team)\b`,
  String.raw`\b(?:we|instacertify)\s+(?:(?:do|does|will|also|only|never|not|usually|may|don[’']t)\s+){0,3}(?:bill|bills)\b`,
  String.raw`\b(?:our|instacertify(?:[’']s)?)\s+(?:hourly\s+)?rates?\b(?!\s+of\s+(?:success|approval))`,
  String.raw`\b(?:representative|authori[sz]ed representative)(?:[’']s)?\s+(?:service\s+)?fees?\b`,
  String.raw`\bquoted as a fixed fee\b`,
  String.raw`\bconsult(?:ing|ants?|ancy)(?:[’']s)?\s+(?:(?:and|or)\s+(?:audit|compliance support|third.party)\s+)?(?:fees?|charges?|pricing|prices?|costs?|retainers?)\b`,
  String.raw`\bprofessional\s+(?:or\s+customs broker\s+)?(?:fees?|charges?)\b`,
  String.raw`\b(?:professional\s+(?:consulting|consultancy|support)|consultancy)\s*(?::|[—–-])\s*(?:fees?|costs?|charges?|depends)\b`,
  String.raw`\bprofessional\s+support\s+costs?\b`,
  String.raw`\b(?:authori[sz]ed indian representative|AIR)\s*(?:\(AIR\)\s*)?(?:fees?|charges?)\b`,
  String.raw`\bif you use a consultant,\s+you may see charges\b`,
  String.raw`\bconsultant assistance may cost\b`,
  String.raw`\binstacertify\s+provides\s+bundled pricing\b`,
  String.raw`\bcovering\s+instacertify(?:[’']s)?\s+professional service\b`,
  String.raw`\bwe\s+(?:provide|offer)\s+(?:transparent|competitive|flat.rate|fixed.price)(?:,\s*flat.rate)?\s+pricing\b`,
  String.raw`\binstacertify\s+for\s+competitive pricing\b`,
  String.raw`\bhow does instacertify handle transparency and pricing\b`,
  String.raw`\bat instacertify,\s+we bundle to keep costs\b`,
  String.raw`\binstacertify conducts pre-inspections\s*\(`,
  String.raw`\byour own current service pricing\b`,
  String.raw`\bconsultancy is separate from\b`,
  String.raw`\bfixture fabrication:\s*if you cannot provide a jig,\s*we can engineer one for an additional fee\b`,
  String.raw`\bwe can engineer one for an additional fee\b`,
  String.raw`\bwe will waive the assessment fee\b`,
].join('|'), 'i');

const EXACT: [RegExp, string][] = [
  [/;\s*and Professional Consulting\s*[—–-]\s*fees for experts who manage the local representative requirements and paperwork\./gi, '.'],
  [/We provide a transparent, fixed-price quote covering Instacertify[’']s professional service, helping you budget accurately for your halal certification needs\./gi,
    'Contact us to discuss the steps involved in your halal certification.'],
  [/We provide transparent pricing, dedicated project support, and end-to-end assistance/gi,
    'We provide dedicated project support and end-to-end assistance'],
  [/Choose Instacertify for competitive pricing, free technical consultation, and end-to-end testing support\./gi,
    'Choose Instacertify for free technical consultation and end-to-end testing support.'],
  [/They use specialist technical consultants because the cost of getting the standard, test sample or licence scope wrong can be much higher than the consultant['’]s fee\./gi,
    'They use specialist technical consultants to help identify the correct standard, test sample and licence scope.'],
  [/Fixture Fabrication:\s*If you cannot provide a jig, we can engineer one for an additional fee\./gi,
    'Fixture Fabrication: If you cannot provide a jig, we can engineer one.'],
  [/Mock audit prep:\s*Instacertify conducts pre-inspections\s*\([^)]*\)\./gi,
    'Mock audit prep: Instacertify conducts pre-inspections.'],
  [/ICEGATE['’]s official material reviewed for this update does not establish a universal consultancy or third-party price\./gi,
    'ICEGATE’s official material reviewed for this update does not establish a universal third-party price.'],
  [/You[’']ll get the standard, the test plan, the lab and the cost\s*[–—-]\s*lab charge and our fee shown separately\./gi,
    'We’ll explain the standard, the test plan, the laboratory and the laboratory charges.'],
  [/(?:(?<=[–—-]\s*)|^)Lab(?:oratory)? charge and our fees? shown separately(?:,?\s+(?:before [^.]*)?)?\.?/gi, 'Laboratory charges are explained before testing is booked.'],
  [/\d+\.\s*Consultancy\s*(?:&|and)\s*Documentation Fee[\s\S]*?depending on toy type\.\s*/gi, ''],
  [/(?:\d+\.\s*)?Consultancy services typically start from[\s\S]*?depending on toy type\.\s*/gi, ''],
  [/The final cost of achieving G Mark for Toys compliance is typically segmented into three primary components:/gi,
    'The final cost of achieving G Mark for Toys compliance includes:'],
  [/Technical review, documentation, lab liaison, filing, query handling and AIR support\s*[—–-]\s*quoted as a fixed fee\./gi,
    'Technical review, documentation, lab liaison, filing, query handling and AIR support.'],
  [/For that reason, I recommend removing specific third-party price ranges from the article unless you intend to publish and maintain your own current service pricing\.\s*/gi, ''],
  [/The real costs are the local establishment licence and warehouse, the representative['’]s service fee, safety assessment and laboratory testing, and Arabic label translation\./gi,
    'The real costs are the local establishment licence and warehouse, safety assessment and laboratory testing, and Arabic label translation.'],
  [/^Lab \+ our fees?$/gi, 'Laboratory testing'],
  [/The cost is generally divided into three parts: professional fees \(Instacertify’s service\), certification body fees, and audit\/logistics expenses\./gi,
    'The cost generally includes certification body fees and audit or logistics expenses.'],
  [/The total budget can also include sample preparation, BIS government fees, marking fees, inspection-related expenses, consultant fees and any additional testing required for scope or grouping\./gi,
    'The total budget can also include sample preparation, BIS government fees, marking fees, inspection-related expenses and any additional testing required for scope or grouping.'],
  [/You must budget for separate laboratory testing expenses, mandatory annual surveillance audits, applicable government taxes, and potential consultant fees if you hire external regulatory compliance experts\./gi,
    'You must budget for separate laboratory testing expenses, mandatory annual surveillance audits and applicable government taxes.'],
  [/Key cost components include: Consultancy and Advisory Fees for scoping, materiality analysis, and framework alignment;\s*/gi,
    'Key cost components include: '],
  [/Additional costs may include consultancy fees for assistance with the application process and implementation support for integrating MAC addresses into product firmware\./gi,
    'Additional costs may include implementation support for integrating MAC addresses into product firmware.'],
  [/CPCB fee, our fee and your yearly fulfilment cost in one quote\./gi, 'We’ll explain the CPCB fees and your yearly waste management obligations.'],
  [/Your quote shows the CPCB fee, our fee and your yearly cost separately/gi, 'Ask us about CPCB fees and your yearly obligations'],
  [/\s*\(Note:\s*Agents or consultants will charge extra service fees above these government rates\.\)/gi, ''],
  [/Cost has three parts: government fees, lab testing fees and our professional fee\.\s*We quote all three separately and in writing before any work starts\./gi,
    'Costs can include government fees and laboratory testing fees. We’ll explain which of these apply to your product.'],
  [/Cost has three parts: government fees, lab testing fees and our professional fee\./gi,
    'Costs can include government fees and laboratory testing fees.'],
  [/Itemised quote\s*[—–-]\s*govt, lab and our fee/gi, 'Information about government and laboratory fees'],
  [/Government fees, lab fees and our fee are listed separately in a written quote\./gi,
    'We’ll explain the government fees and laboratory fees that apply to your product.'],
  [/Two numbers, always shown separately:\s*the lab charge, which depends on ([^;]+);\s*and our fee[^.]*\./gi,
    'The laboratory charge depends on $1.'],
  [/You can also apply yourself\s*[–—-]\s*what you pay us for is getting it right first time\./gi,
    'You can also apply yourself, or ask our team to help you prepare and check your application.'],
  [/We charge a transparent professional fee,? separate from any [^.]*?, and explain exactly what[’']s included before you commit\./gi,
    'We’ll explain exactly what our service includes before you commit.'],
  [/We charge a transparent professional fee separate from any [^.]*?, and all timelines we share reflect the work we control/gi,
    'The timelines we share reflect the work we control'],
  [/For the fee figures used (?:here|in this guide), the government registration fee is (taken as )?(₹[\d,]+) and consultant charges [^.]*\./gi,
    'For the fee figures used here, the government registration fee is $2.'],
  [/Government fees, consultant charges and requirements can change\./gi,
    'Government fees and requirements can change.'],
  [/Testing and consultancy fees strain small budgets/gi, 'Testing fees strain small budgets'],
  [/Instacertify provides precise, model-specific quotes for the variable Testing and Consultancy fees\./gi,
    'Instacertify can provide model-specific quotes for the laboratory testing required.'],
  [/Registration Cost \(Government\s*&\s*Professional Fees\)/gi, 'Registration Cost (Government Fees)'],
  [/Professional fee and government fees itemised separately/gi, 'Information about applicable government fees'],
  [/Transparent breakdown of laboratory, testing, and consultancy charges/gi, 'Information about laboratory and testing charges'],
  [/^(?:Are hidden consulting fees and vague certification timelines about to blow your project budget\?)$/gi,
    'How can you plan your certification project?'],
  [/You may pay bank charges for the AD code letter or a professional fee if an agent files for you\./gi,
    'You may pay bank charges for the AD code letter.'],
  [/The overall cost includes mandatory government fees and professional consultancy fees\./gi,
    'The overall cost includes mandatory government fees.'],
  [/The cost varies based on product type, testing, and consultancy fees\./gi,
    'The cost varies based on product type and testing.'],
  [/involves several government fees, alongside potential testing and consultancy charges\./gi,
    'involves several government fees and potential testing charges.'],
  [/The total registration cost includes a one-time government fee and our professional service fees\./gi,
    'The total registration cost includes a one-time government fee.'],
  [/The costs are generally split into official government fees \(paid to SASO\) and professional fees \(paid to the Certification Body\)\./gi,
    'The costs are generally split into official government fees (paid to SASO) and fees paid to the Certification Body.'],
];

// Additional references to Instacertify's service prices and pricing policies.
const SERVICE_PRICING: [RegExp, string][] = [
  [/\b3\.\s*Fixed and competitive, based on scope \(List 1 vs\. List 2\)\.\s*/gi, ''],
  [/The cost is structured around three main components:(?=\s*1\.\s*Product Testing Fees)/gi, 'The cost includes:'],
  [/Best pricing\s*[—–-]\s*typically/gi, 'Laboratory testing typically costs'],
  [/Program fees depend on product category, number of models, and support scope\./gi, 'Testing requirements depend on product category and number of models.'],
  [new RegExp("\\bInstacertify(?:\\s+all-in)?\\s+Package\\s*:\\s*₹\\s*[\\d,.]+(?:\\s*[–-]\\s*₹?\\s*[\\d,.]+)?\\s*(?:lakhs?|l)?\\s*all-in(?:\\s*\\([^)]*\\))?(?:\\s*[—–-]\\s*50%\\s*less than consultants charging ₹\\s*1\\s*lakh)?\\s*\\.?", 'gi'), ""],
  [new RegExp("\\bConsulting\\s*:\\s*₹\\s*5,000\\s*[–-]\\s*₹?\\s*15,000\\s*\\.?", 'gi'), ""],
  [new RegExp("\\bPricing\\s*:\\s*₹\\s*2\\.5\\s*lakh\\s*\\(basic EMC\\)\\s*\\|\\s*₹\\s*6\\s*lakh\\s*\\(IoT\\s*\\+\\s*cybersecurity\\)(?:\\s*[—–-]\\s*20%\\s*less\\s*than market average)?\\s*\\.(?:\\s*MSMEs\\s*:\\s*Extra\\s*15%\\s*off\\s*\\.)?", 'gi'), ""],
  [new RegExp("\\bPricing\\s*:\\s*₹\\s*2\\.5\\s*lakh\\s*\\(technical\\)\\s*\\|\\s*₹\\s*4\\s*lakh\\s*\\(formulation\\)\\s*\\.(?:\\s*Bio-pesticides\\s*:\\s*₹\\s*3\\s*lakh\\s*\\.)?", 'gi'), ""],
  [new RegExp("\\bPricing\\s*:\\s*₹\\s*45,000\\s*all-in\\s*\\(SPR/Consortium\\)\\s*\\.(?:\\s*Startups\\s*:\\s*₹\\s*25,000\\s*\\.)?(?:\\s*100%\\s*money-back if rejected\\s*\\.)?", 'gi'), ""],
  [new RegExp("\\bPricing transparency\\s*:\\s*₹\\s*9,999\\s*for\\s*1[–-]3\\s*BOMs\\s*,\\s*₹\\s*3,400\\s*each\\s*for\\s*4[–-]10\\s*\\(contact sales for bulk\\)\\s*\\.?", 'gi'), ""],
  [new RegExp("\\bSelf-Certification\\s*\\(Low Risk\\):\\s*If you only need a consultant to help compile a technical file,\\s*it might cost between ₹\\s*25,000\\s*to\\s*₹\\s*60,000\\s*\\.", 'gi'), "Self-Certification (Low Risk): A consultant can help you compile a technical file."],
  [new RegExp("\\bFree audit\\s*:\\s*\\.", 'gi'), "Free audit available."],
  [new RegExp("^Transparent pricing$", 'gi'), "Clear communication"],
  [new RegExp("^One Pricing$", 'gi'), "Service coverage"],
  [new RegExp("^₹\\s*3,999\\s*/\\s*All Inclusive$", 'gi'), "Documentation support"],
  [new RegExp("\\bHonest,\\s*transparent\\s*pricing\\b", 'gi'), "Government and laboratory fees"],
  [new RegExp("\\bTransparent\\s*Pricing,\\s*No\\s*Hidden\\s*Charges\\b", 'gi'), "Working with Instacertify"],
  [new RegExp("\\bTransparent\\s*pricing\\s*with\\s*no\\s*hidden\\s*charges\\b", 'gi'), "Support throughout the testing process"],
  [new RegExp("\\bTransparent\\s*pricing\\s*and\\s*faster\\s*approvals\\b", 'gi'), "Support throughout the approval process"],
  [new RegExp("\\bClear,\\s*written\\s*quotes\\s*shared\\s*upfront\\s*—\\s*no\\s*hidden\\s*charges\\.", 'gi'), "We explain the requirements and the scope of work before you start."],
  [new RegExp("\\bNo\\s*hidden\\s*charges\\s*—\\s*ever\\.", 'gi'), "We explain the applicable government and laboratory fees."],
  [new RegExp("\\bNo\\s*hidden\\s*charges\\.\\s*Just\\s*clear,\\s*competitive\\s*pricing\\.", 'gi'), "We explain the laboratory tests your product requires."],
  [new RegExp("\\bCustomized\\s*pricing\\s*based\\s*on\\s*your\\s*product\\s*and\\s*testing\\s*scope\\b", 'gi'), "Testing plans based on your product and testing scope"],
  [new RegExp("\\bBest\\s*Pricing\\b", 'gi'), "Expert guidance"],
  [new RegExp("\\bUpfront\\s*Fee\\s*Transparency\\b", 'gi'), "Clear certification requirements"],
  [new RegExp("\\bOne\\s*written\\s*price\\s*before\\s*we\\s*start\\b", 'gi'), "Scope of work confirmed before we start"],
  [new RegExp("\\bOur\\s*team\\s*prepares\\s*the\\s*application,\\s*fees\\s*breakdown\\s*and\\s*final\\s*review\\.", 'gi'), "Our team prepares the application and completes the final review."],
  [new RegExp("\\bYou\\s*get\\s*a\\s*written\\s*quote\\s*and\\s*scope\\s*of\\s*work\\s*before\\s*any\\s*fee\\s*is\\s*payable\\.", 'gi'), "We confirm the scope of work in writing before you start."],
  [new RegExp("\\bGovernment\\s*and\\s*statutory\\s*fees,\\s*where\\s*applicable,\\s*are\\s*separate\\s*and\\s*are\\s*always\\s*shown\\s*to\\s*you\\s*transparently\\.", 'gi'), "We explain any government and statutory fees that apply to your product."],
  [new RegExp("\\bprovide\\s*a\\s*customized\\s*solution\\s*with\\s*transparent\\s*pricing\\s*and\\s*timelines\\.", 'gi'), "provide a customized solution and explain the expected timelines."],
  [new RegExp("\\bHow\\s*much\\s*does\\s*ISO\\s*certification\\s*cost,\\s*and\\s*are\\s*there\\s*hidden\\s*fees\\?", 'gi'), "How much does ISO certification cost?"],
  [new RegExp("\\bConsultant\\s*assistance:\\s*₹10,000–₹25,000\\.\\s*", 'gi'), ""],
  [new RegExp("\\bDocumentation:\\s*A\\s*fixed\\s*cost\\s*may\\s*apply\\s*toward\\s*documentation\\s*preparation,\\s*declarations,\\s*authority\\s*coordination,\\s*and\\s*consultancy\\s*support\\s*depending\\s*on\\s*scope\\s*and\\s*device\\s*quantity\\.", 'gi'), ""],
  [new RegExp("\\bAdditionally,\\s*you\\s*should\\s*factor\\s*in\\s*the\\s*cost\\s*of\\s*hiring\\s*compliance\\s*consultants\\s*like\\s*Instacertify,\\s*which\\s*ultimately\\s*saves\\s*you\\s*money\\s*by\\s*preventing\\s*costly\\s*testing\\s*errors\\s*and\\s*delays\\.", 'gi'), "Compliance consultants like Instacertify can help you avoid testing errors and delays."],
  [new RegExp("\\bThe\\s*consultation\\s*is\\s*normally\\s*valued\\s*at\\s*₹4,999\\s*and\\s*is\\s*currently\\s*offered\\s*at\\s*₹499\\s*as\\s*a\\s*consultation\\s*offer\\.\\s*", 'gi'), ""],
  [new RegExp("\\bInstacertify\\s*can\\s*schedule\\s*a\\s*one\\-hour\\s*expert\\s*call\\s*for\\s*₹499\\s*to\\s*review\\b", 'gi'), "Instacertify can schedule a one-hour expert call to review"],
  [new RegExp("\\ba\\s*one\\-hour\\s*expert\\s*call\\s*is\\s*available\\s*for\\s*₹499\\.", 'gi'), "you can contact Instacertify to arrange a one-hour expert call."],
  [new RegExp("\\bOur\\s*consulting\\s*solutions\\s*start\\s*from\\s*approximately\\s*₹12,000\\s*\\+\\s*GST,\\s*depending\\s*on\\s*the\\s*scope\\s*and\\s*complexity\\s*of\\s*the\\s*project\\.", 'gi'), ""],
  [new RegExp("\\bISO\\s*9001\\s*Certification\\s*Starting\\s*From\\s*₹9,001\\*", 'gi'), "ISO 9001 Certification Support"],
  [new RegExp("\\bISO\\s*9001\\s*certification\\s*solutions\\s*from\\s*Instacertify\\s*start\\s*from\\s*₹9,001\\*\\.\\s*Final\\s*pricing\\s*depends\\s*on\\s*the\\s*standard,\\s*scope,\\s*organisation\\s*size,\\s*locations,\\s*audit\\s*requirements\\s*and\\s*applicable\\s*certification\\-body\\s*charges\\.", 'gi'), "Contact Instacertify to discuss your ISO 9001 certification requirements."],
  [new RegExp("\\bInstacertify\\s*bundles\\s*renewal\\s*at\\s*₹4,999\\s*\\(all\\-inclusive\\)\\.\\s*Save\\s*money\\.\\s*Stay\\s*legal\\.", 'gi'), "Instacertify can help you renew your licence."],
  [new RegExp("\\bOur\\s*end\\-to\\-end\\s*services\\s*include\\s*portal\\s*registration,\\s*target\\s*modeling,\\s*recycler\\s*tie\\-ups,\\s*and\\s*audit\\s*defense—bundled\\s*for\\s*under\\s*₹1\\s*lakh\\.", 'gi'), "Our end-to-end services include portal registration, target modeling, recycler tie-ups, and audit defense."],
  [new RegExp("\\bAt\\s*Instacertify,\\s*packages\\s*from\\s*₹40k\\s*include\\s*labs—ROI\\s*in\\s*one\\s*shipment\\.", 'gi'), ""],
  [new RegExp("\\bAt\\s*Instacertify,\\s*our\\s*bundled\\s*packages\\s*start\\s*at\\s*SAR\\s*10,000,\\s*including\\s*labs—saving\\s*25%\\s*vs\\.\\s*DIY\\.", 'gi'), ""],
  [new RegExp("\\b7\\-day\\s*pre\\-test\\s*\\+\\s*full\\s*filing\\s*\\+\\s*FCC\\s*ID\\s*→\\s*₹2\\.5\\s*lakh\\s*all\\-in\\s*\\(SDoC\\)\\s*or\\s*₹4\\.5\\s*lakh\\s*\\(Certification\\)\\s*\\.", 'gi'), ""],
  [new RegExp("₹2\\.5–₹6\\s*lakh\\s*all\\-in\\s*,\\s*including\\s*audits—saving\\s*clients\\s*20–30%\\s*\\.", 'gi'), ""],
  [new RegExp("\\bWe\\s*offer\\s*7\\-day\\s*testing\\s*plus\\s*filing\\s*and\\s*design\\s*for\\s*₹9,000\\s*per\\s*SKU\\s*all\\-in\\.", 'gi'), ""],
  [new RegExp("\\bFiling\\s*is\\s*₹5,000\\s*per\\s*SKU\\s*for\\s*claims\\.\\s*", 'gi'), ""],
  [new RegExp("\\bConsultancy/Audit\\s*:\\s*₹20k\\-50k\\s*\\(optional,\\s*saves\\s*30%\\s*time\\)\\.", 'gi'), ""],
  [new RegExp("\\bConsultancy/Audit:\\s*₹20k\\-50k\\s*\\(optional,\\s*saves\\s*30%\\s*time\\)\\.", 'gi'), ""],
  [new RegExp("\\+\\s*₹5K–15K\\s*testing/consulting\\.", 'gi'), "plus applicable testing costs."],
  [new RegExp("\\bAdd\\s*₹5,000–₹15,000\\s*for\\s*tests/consulting\\.", 'gi'), "Additional laboratory testing costs may apply."],
  [new RegExp("\\bPortal\\s*Registration:\\s*Free\\s*\\(but\\s*SAR\\s*500\\s*setup\\s*consult\\s*optional\\)\\.", 'gi'), "Portal Registration: Free."],
  [new RegExp("\\bAdditional\\s*costs\\s*may\\s*apply\\s*for\\s*third\\-party\\s*testing,\\s*conformity\\s*assessment,\\s*or\\s*consultancy\\s*support\\s*depending\\s*on\\s*your\\s*product['’]s\\s*category\\s*and\\s*complexity\\.", 'gi'), "Additional costs may apply for third-party testing or conformity assessment depending on your product's category and complexity."],
  [new RegExp("\\bexcluding\\s*shipping\\s*and\\s*consulting\\.", 'gi'), "excluding shipping."],
  [new RegExp("\\bYour\\s*only\\s*costs\\s*are\\s*a\\s*Class\\s*3\\s*DSC\\s*\\(about\\s*₹1,500–₹3,500\\)\\s*and\\s*any\\s*professional\\s*help\\s*you\\s*choose\\.", 'gi'), "You may need to pay for a Class 3 DSC (about ₹1,500–₹3,500)."],
  [new RegExp("\\bCosts\\s*that\\s*may\\s*arise\\s*outside\\s*the\\s*portal—such\\s*as\\s*obtaining\\s*a\\s*DSC\\s*where\\s*required\\s*or\\s*engaging\\s*a\\s*professional\\s*consultant—are\\s*separate\\s*from\\s*ICEGATE['’]s\\s*own\\s*registration\\s*process\\.", 'gi'), "Costs that may arise outside the portal—such as obtaining a DSC where required—are separate from ICEGATE's own registration process."],
  [new RegExp("\\bPricing\\s*depends\\s*on\\s*formulation\\s*complexity,\\s*the\\s*number\\s*of\\s*markets,\\s*and\\s*whether\\s*existing\\s*data\\s*is\\s*available\\.\\s*Indicative\\s*ranges:", 'gi'), "Timelines depend on formulation complexity, the number of markets, and whether existing data is available."],
  [new RegExp("\\bFees,\\s*charges\\s*and\\s*timelines\\b", 'gi'), "Services and timelines"],
  [new RegExp("\\bFees\\s*are\\s*indicative;\\s*a\\s*firm\\s*quotation\\s*is\\s*issued\\s*after\\s*reviewing\\s*your\\s*formulation\\.", 'gi'), "We confirm the timeline after reviewing your formulation."],
  [new RegExp("\\bwhether\\s*you\\s*need\\s*an\\s*SDS\\s*or\\s*an\\s*exemption\\s*sheet,\\s*what\\s*it\\s*will\\s*cost,\\s*and\\s*how\\s*long\\s*it\\s*will\\s*take\\.", 'gi'), "whether you need an SDS or an exemption sheet and how long it will take."],
  [new RegExp("\\bAlways\\s*the\\s*best\\s*price:\\s*transparent\\s*quotes,\\s*no\\s*hidden\\s*charges,\\s*and\\s*series\\s*planning\\s*that\\s*cuts\\s*testing\\s*costs\\.", 'gi'), "Series planning: we help you identify tests that can cover multiple models."],
  [new RegExp("\\bwith\\s*our\\s*actual\\s*testing\\s*prices,\\s*the\\s*government\\s*fees,", 'gi'), "with laboratory testing prices, the government fees,"],
  [new RegExp("\\bTransparent\\s*Communication:\\s*No\\s*hidden\\s*fees\\s*or\\s*confusing\\s*jargon\\.\\s*We\\s*provide\\s*clear\\s*timelines\\s*and\\s*costs\\s*upfront,\\s*keeping\\s*you\\s*informed\\s*at\\s*every\\s*stage\\.", 'gi'), "Transparent Communication: We explain the process in plain language and keep you informed at every stage."],
  [new RegExp("\\b100%\\s*Transparency:\\s*No\\s*hidden\\s*fees,\\s*no\\s*last\\-minute\\s*surprises\\.\\s*We\\s*provide\\s*clear\\s*timelines,\\s*detailed\\s*cost\\s*structures,\\s*and\\s*real\\-time\\s*updates\\s*on\\s*your\\s*application\\s*status\\.", 'gi'), "Clear Communication: We provide clear timelines and real-time updates on your application status."],
  [new RegExp("\\b100%\\s*Transparency:\\s*You\\s*are\\s*kept\\s*informed\\s*at\\s*every\\s*stage\\.\\s*We\\s*believe\\s*in\\s*clear\\s*communication\\s*and\\s*no\\s*hidden\\s*fees\\.", 'gi'), "Clear Communication: You are kept informed at every stage."],
  [new RegExp("\\bInstacertify\\s*provides\\s*a\\s*clear\\s*quotation\\s*upfront\\s*—\\s*no\\s*hidden\\s*charges,\\s*no\\s*delays\\.", 'gi'), "Instacertify explains the requirements before you start."],
  [new RegExp("\\bInstacertify\\s*provides\\s*transparent,\\s*all\\-inclusive\\s*quotations\\s*to\\s*ensure\\s*predictable\\s*compliance\\s*costs\\.", 'gi'), "Instacertify explains the requirements and steps involved in your certification."],
  [new RegExp("\\bWe\\s*offer\\s*a\\s*free,\\s*detailed\\s*consultation\\s*to\\s*evaluate\\s*your\\s*product\\s*and\\s*provide\\s*a\\s*transparent,\\s*all\\-inclusive\\s*cost\\s*estimate\\.", 'gi'), "We offer a free, detailed consultation to evaluate your product and explain the certification process."],
  [new RegExp("\\bwe\\s*provide\\s*a\\s*transparent,\\s*all\\-inclusive\\s*quotation\\s*detailing\\s*the\\s*projected\\s*G\\s*Mark\\s*certification\\s*cost\\s*and\\s*timeline\\.", 'gi'), "we explain the projected G Mark certification requirements and timeline."],
  [new RegExp("\\bWe\\s*commit\\s*to\\s*providing\\s*a\\s*detailed,\\s*single\\-figure\\s*quotation\\s*that\\s*is\\s*all\\-inclusive,\\s*ensuring\\s*you\\s*are\\s*never\\s*surprised\\s*by\\s*hidden\\s*fees\\.", 'gi'), "We explain the steps involved in your certification."],
  [new RegExp("\\bOur\\s*goal\\s*is\\s*to\\s*make\\s*your\\s*total\\s*G\\s*Mark\\s*certification\\s*cost\\s*predictable\\s*and\\s*justifiable\\.", 'gi'), "Our goal is to help you understand the G Mark certification process."],
  [new RegExp("\\bInstacertify['’]s\\s*Transparency\\s*Commitment:", 'gi'), "How Instacertify supports you:"],
  [new RegExp("\\bInstaCertify\\s*shares\\s*a\\s*clear\\s*cost\\s*sheet\\s*before\\s*kickoff\\s*and\\s*optimizes\\s*samples\\s*to\\s*control\\s*spend\\.", 'gi'), "InstaCertify explains the testing requirements before kickoff and helps optimize samples to control laboratory costs."],
  [new RegExp("\\bContact\\s*us\\s*now\\s*for\\s*a\\s*personalized\\s*consultation\\s*and\\s*a\\s*fixed\\-price\\s*quote\\.", 'gi'), "Contact us now for a personalized consultation."],
  [new RegExp("\\bContact\\s*our\\s*compliance\\s*team\\s*for\\s*a\\s*bespoke,\\s*fixed\\-fee\\s*quotation\\.", 'gi'), "Contact our compliance team to discuss your testing requirements."],
  [new RegExp("\\bWe\\s*provide\\s*customized,\\s*fixed\\-fee\\s*quotes\\s*that\\s*cover\\s*the\\s*initial\\s*test\\s*run,\\s*technical\\s*debugging\\s*support,\\s*and\\s*the\\s*final\\s*GCF/PTCRB\\-ready\\s*report\\.", 'gi'), "Our support covers the initial test run, technical debugging support, and the final GCF/PTCRB-ready report."],
  [new RegExp("\\bTransparent,\\s*competitive\\s*pricing\\.\\s*", 'gi'), ""],
  [new RegExp("\\bYou\\s*receive\\s*a\\s*clear\\s*quotation\\s*before\\s*testing\\s*begins,\\s*with\\s*no\\s*hidden\\s*charges\\.", 'gi'), "You receive a laboratory testing quotation before testing begins."],
  [new RegExp("\\bWe\\s*ensure\\s*zero\\s*hidden\\s*costs\\.", 'gi'), ""],
  [new RegExp("\\bWhat\\s*we\\s*quote\\s*is\\s*what\\s*we\\s*deliver\\.\\s*", 'gi'), ""],
  [new RegExp("\\bReady\\s*for\\s*STQC\\?\\s*Let\\s*Instacertify\\s*Save\\s*You\\s*₹1\\s*Lakh\\s*on\\s*Costs\\b", 'gi'), "Ready for STQC? Talk to Instacertify"],
  [new RegExp("\\bLet\\s*Instacertify\\s*Save\\s*You\\s*₹1\\s*Lakh\\s*on\\s*Costs\\b", 'gi'), "Talk to Instacertify"],
  [new RegExp("\\bhow\\s*we\\s*make\\s*it\\s*happen\\s*globally\\s*\\(including\\s*outside\\s*India\\),\\s*and\\s*the\\s*pricing\\s*that\\s*fits\\s*your\\s*scale\\.", 'gi'), "and how we make it happen globally (including outside India)."],
];

const SERVICE_PRICING_LABEL = /^(?:(?:\d+|[A-Z])[.)]\s*)?(?:consultanc(?:y|ies)|consulting|consulting and documentation|project management and documentation|professional assistance(?:\s*\([^)]*\))?|AIR\s*\/\s*consultant|gap assessment and documentation support|authori[sz]ed representative\s*\/\s*notification service(?:\s*\([^)]*\))?|indonesian representative\s*\/\s*registration service|consulting, translation, sample logistics|consultancy or compliance support|documentation charges)(?:\s*\(instacertify\))?\s*[.:]?$/i;
const SERVICE_PRICING_EXTRA = /\b(?:transparent|competitive|best|customized)\s+pricing\b|^one\s+pricing$|\b₹\s*3,999\s*\/\s*All Inclusive\b/i;

function matchesServicePricing(value: string): boolean {
  if (SERVICE_PRICING_EXTRA.test(value)) return true;
  return SERVICE_PRICING.some(([pattern]) => {
    pattern.lastIndex = 0;
    const found = pattern.test(value);
    pattern.lastIndex = 0;
    return found;
  });
}

const normalize = (s: string) => s.replace(/\u00a0/g, ' ').replace(/\s+/g, ' ');

export function mentionsCompanyFees(value: string): boolean {
  if (!value) return false;
  const s = normalize(value);
  if (/fee|charg|pric|cost|commission|markup|remuneration|pay|paid|packages|quote ours|rates?|bill|retainer|consultancy is separate/i.test(s) && COMPANY_FEE.test(s)) return true;
  if (/pric|₹|SAR|consult|hidden|fee|cost|quote|quotation|inclusive|expert call|audit|transparency|communication/i.test(s)) return matchesServicePricing(s);
  return false;
}

/** Remove references to Instacertify's fees while retaining government and laboratory information. */
export function withoutCompanyFees(value: string): string {
  if (!value || !mentionsCompanyFees(value)) return value;
  let out = value;
  for (const [pattern, replacement] of EXACT) out = out.replace(pattern, replacement);
  for (const [pattern, replacement] of SERVICE_PRICING) out = out.replace(pattern, replacement);
  out = out.replace(/\b(?:transparent|competitive|best|customized)\s+pricing\b/gi, 'clear communication');
  if (out !== value) {
    out = out.replace(/[ \t]{2,}/g, ' ');
    out = out.trim() ? (value.match(/^\s*/)?.[0] ?? '') + out.trim() + (value.match(/\s*$/)?.[0] ?? '') : '';
  }
  if (!mentionsCompanyFees(out)) return out;

  // Remove a consulting fee from a list, keeping the other items in the sentence.
  const term = String.raw`(?:(?:potential|additional|extra|any|the|our|your)\s+)*(?:(?:${CONSULTING}|instacertify(?:[’']s)?)(?:${SEP}${MOD}){0,3}|our(?:\s+${MOD}){0,3})\s+${FEE}(?:\s*\([^)]*\))?`;
  const marker = '\u0001';
  const lists: [RegExp, string][] = [
    [new RegExp(String.raw`,\s*(?:and|or)\s+${term}(?=\s*[.,;:)])`, 'gi'), marker],
    [new RegExp(String.raw`\s*,\s*${term}(?=\s*[.;:)])`, 'gi'), marker],
    [new RegExp(String.raw`\s*(?:,|and|or|\+|&)\s*${term}(?=\s*[.,;:)])`, 'gi'), ''],
    [new RegExp(String.raw`,\s*${term}(?=\s*,)`, 'gi'), ''],
    [new RegExp(String.raw`\s*(?:,\s*)?(?:excluding|plus)\s+${term}(?=\s*[.,;:)])`, 'gi'), ''],
  ];
  for (const [pattern, replacement] of lists) out = out.replace(pattern, replacement);
  while (out.includes(marker)) {
    const at = out.indexOf(marker);
    out = out.slice(0, at) + out.slice(at + 1);
    let depth = 0;
    for (let i = at - 1; i >= 0; i--) {
      const ch = out[i];
      if (ch === ')') depth++;
      else if (ch === '(') {
        if (depth === 0) break;
        depth--;
      } else if (depth === 0) {
        if (ch === ',' && !(/\d/.test(out[i - 1] ?? '') && /\d/.test(out[i + 1] ?? ''))) {
          const last = out.slice(i + 1, at);
          if (!/^\s*(?:and|or)\s/i.test(last)) out = out.slice(0, i) + ' and ' + out.slice(i + 1).trimStart();
          break;
        }
        if (ch === ':' || ch === ';' || (ch === '.' && /\s/.test(out[i + 1] ?? ''))) break;
      }
    }
  }
  out = out.replace(/,\s+(?:and|or)\s+(?:and|or)\s+/gi, ' and ');
  if (out !== value) {
    out = out
      .replace(/\b(?:are|is)\s+(?:generally\s+)?(?:broken|divided|split)\s+into\s+(?:two|three|four)\s+parts:/gi, 'include:')
      .replace(/\bThere are (?:two|three|four) parts:/gi, 'Costs can include:')
      .replace(/\bcategorized into three components:/gi, 'categorized into the following components:');
  }

  const parts = out.split(/(?<=[.!?])\s+(?=[A-Z0-9“"‘(\[₹$€£-])|\n+/);
  const kept: string[] = [];
  let removed = false;
  for (const part of parts) {
    if (mentionsCompanyFees(part)) {
      removed = true;
      continue;
    }
    // Drop a sentence that refers back to the fee just removed.
    if (removed && /^(?:This|That|The)\s+(?:fee|charge)\b/i.test(part.trim())) continue;
    kept.push(part);
  }
  out = kept.join(' ').trim();
  if (out.startsWith('The final cost of achieving G Mark for Toys compliance includes:')) {
    out = out.replace(/\b2\.\s+(?=Laboratory Testing Fees)/, '1. ').replace(/\b3\.\s+(?=Notified Body)/, '2. ');
  }
  return out;
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const INLINE = new Set(['a', 'abbr', 'b', 'bdi', 'bdo', 'br', 'cite', 'code', 'data', 'del', 'dfn', 'em', 'i', 'ins', 'kbd', 'mark', 'q', 's', 'samp', 'small', 'span', 'strong', 'sub', 'sup', 'time', 'u', 'wbr', 'svg', 'img', 'picture', 'label']);
const SKIP = new Set(['script', 'style', 'svg', 'textarea', 'noscript', 'head']);

function plain(n: N): string {
  if (n.type === 2) return decodeHTML(n.value ?? '');
  if (n.type === 1 && ['script', 'style', 'svg'].includes(n.name ?? '')) return '';
  return (n.children ?? []).map(plain).join(n.type === 1 && !INLINE.has(n.name ?? '') ? ' ' : '');
}
const txt = (n?: N) => n ? normalize(plain(n)).trim() : '';
function allText(n: N, out: N[] = []): N[] {
  if (n.type === 2) out.push(n);
  else for (const c of n.children ?? []) allText(c, out);
  return out;
}
const els = (n?: N) => (n?.children ?? []).filter((c) => c.type === 1);
function remove(n: N) {
  const p = n.parent;
  if (p?.children) p.children = p.children.filter((c) => c !== n);
}
function all(n: N, test: (n: N) => boolean, out: N[] = []): N[] {
  if (n.type === 1 && test(n)) out.push(n);
  for (const c of [...(n.children ?? [])]) all(c, test, out);
  return out;
}
function attached(n: N, root: N): boolean {
  let p: N | undefined = n;
  while (p) {
    if (p === root) return true;
    p = p.parent;
  }
  return false;
}
function setText(n: N, value: string) {
  // Preserve anchors used by navigation and tables of contents, as well as images.
  const anchors = all(n, (x) => x !== n && !!x.attributes?.id).map((x) => {
    const a: N = { type: 1, name: 'span', attributes: { id: x.attributes.id }, children: [], parent: n };
    return a;
  });
  for (const image of all(n, (x) => x !== n && x.name === 'img')) {
    image.parent = n;
    anchors.push(image);
  }
  n.children = [...anchors, { type: 2, value: esc(value), attributes: {}, parent: n }];
}
function isFeeLabel(value: string): boolean {
  const s = normalize(value).trim();
  if (!s || s.length > 110) return false;
  return mentionsCompanyFees(s) || /^(?:(?:[A-Z]|\d+|[IVX]+)[.)]\s*)?(?:service|coordination|documentation)\s+fees?\s*[:*]?$/i.test(s) && /instacertify/i.test(s);
}
const classesOf = (n: N) => (n.attributes?.class ?? '').split(/\s+/);
function headingLevel(n: N): number {
  const m = /^h([1-6])$/.exec(n.name ?? '');
  return m ? Number(m[1]) : 0;
}

function cleanData(value: unknown, key = ''): unknown {
  if (typeof value === 'string') {
    if (['url', '@id', 'id', 'href', 'src', 'image', 'sameAs', 'logo', 'item'].includes(key)) return value;
    if (/<[a-z][^>]*>/i.test(value) && mentionsCompanyFees(decodeHTML(value.replace(/<[^>]+>/g, ' ')))) return withoutCompanyFeesHtml(value);
    return withoutCompanyFees(value);
  }
  if (Array.isArray(value)) {
    return value.flatMap((item) => {
      if (item && typeof item === 'object') {
        const o = item as Record<string, unknown>;
        const question = o['@type'] === 'Question' ? o.name : undefined;
        if (typeof question === 'string' && mentionsCompanyFees(question) && !withoutCompanyFees(question)) return [];
      }
      const cleaned = cleanData(item, key);
      if (typeof item === 'string' && item && cleaned === '') return [];
      return [cleaned];
    });
  }
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, cleanData(v, k)]));
  }
  return value;
}

function rewriteBlock(n: N) {
  const before = txt(n);
  if (!before || !mentionsCompanyFees(before)) return;
  let after = withoutCompanyFees(before);

  // Preserve links and inline formatting when each affected sentence is in a separate text node.
  const texts = [] as N[];
  const collect = (x: N) => {
    if (x.type === 2) texts.push(x);
    else if (!['script', 'style', 'svg'].includes(x.name ?? '')) for (const c of x.children ?? []) collect(c);
  };
  collect(n);
  if (texts.length > 1) {
    const affected = texts.filter((t) => mentionsCompanyFees(decodeHTML(t.value ?? '')));
    const occurrences = (before.match(new RegExp(COMPANY_FEE.source, 'gi')) ?? []).length;
    const nodeOccurrences = affected.reduce((sum, t) => sum + (decodeHTML(t.value ?? '').match(new RegExp(COMPANY_FEE.source, 'gi')) ?? []).length, 0);
    if (affected.length && occurrences === nodeOccurrences) {
      const changes = affected.map((t) => {
        const original = decodeHTML(t.value ?? '');
        return { t, original, next: withoutCompanyFees(original) };
      });
      // Only use partial replacement if it retains the same information as rewriting the whole block.
      const candidate = changes.map((c) => c.next.trim()).join(' ');
      if (changes.every((c) => c.next.trim()) && changes.length === 1) {
        const c = changes[0];
        const combined = before.replace(normalize(c.original).trim(), normalize(c.next).trim());
        if (normalize(combined).trim() === normalize(after).trim() || (!mentionsCompanyFees(combined) && candidate && combined.length >= after.length)) {
          // Keep original links if the replacement is consistent.
          if (!mentionsCompanyFees(combined)) {
            c.t.value = esc(c.next);
            return;
          }
        }
      }
    }
  }

  if (!after) {
    const p = n.parent;
    if (p && ['li', 'article'].includes(p.name ?? '') && els(p).filter((x) => x !== n && txt(x)).length === 0) {
      remove(p);
      return;
    }
    if (['li', 'p', 'tr'].includes(n.name ?? '')) {
      if (n.attributes?.id && p) {
        n.name = 'span';
        n.children = [];
        n.attributes = { id: n.attributes.id };
      } else remove(n);
      return;
    }
    if (headingLevel(n)) after = 'How we can help';
    else if (n.name === 'title') after = 'Instacertify';
    else after = 'Contact us to discuss your requirements.';
  }

  // Keep links that were inside the original block when their label remains in the rewritten text.
  const links = all(n, (x) => x.name === 'a' && !!x.attributes?.href);
  setText(n, after);
  for (const link of links) {
    const label = txt(link);
    if (!label) continue;
    const target = (n.children ?? []).find((c) => c.type === 2 && decodeHTML(c.value ?? '').includes(label));
    if (!target) continue;
    const content = decodeHTML(target.value ?? '');
    const at = content.indexOf(label);
    const pieces: N[] = [];
    if (at > 0) pieces.push({ type: 2, value: esc(content.slice(0, at)), attributes: {}, parent: n });
    link.parent = n;
    pieces.push(link);
    if (at + label.length < content.length) pieces.push({ type: 2, value: esc(content.slice(at + label.length)), attributes: {}, parent: n });
    n.children!.splice(n.children!.indexOf(target), 1, ...pieces);
  }
}

function onlyInline(n: N): boolean {
  return (n.children ?? []).every((c) => c.type !== 1 || (INLINE.has(c.name ?? '') && onlyInline(c)));
}

export function withoutCompanyFeesHtml(html: string): string {
  const root = parse(html) as unknown as N;
  const initiallyPopulated = all(root, (x) => ['ul', 'ol', 'tbody', 'dl', 'table'].includes(x.name ?? '') && els(x).length > 0);

  // Remove standalone consulting-price rows while keeping government subsidies and laboratory fees.
  for (const n of all(root, (x) => x.name === 'tr' || x.name === 'li')) {
    if (!attached(n, root)) continue;
    if (n.name === 'tr') {
      const cells = els(n).filter((c) => c.name === 'td' || c.name === 'th');
      const label = txt(cells[0]);
      const rest = cells.slice(1).map(txt).join(' ');
      if (SERVICE_PRICING_LABEL.test(label) && /₹|\$|\bINR\b|\bUSD\b|\bSAR\b|\d[\d,]*\s*[-–]\s*\d|quoted per/i.test(rest) && !/assistance|subsid/i.test(rest)) {
        remove(n);
      }
    } else if (SERVICE_PRICING_LABEL.test(txt(n))) {
      const siblings = els(n.parent).filter((x) => x !== n).map(txt).join(' ');
      if (/fees?|charges?|costs?/i.test(siblings)) remove(n);
    }
  }

  // Preserve cards, list items and their icons when only the wording needs to change.
  for (const t of allText(root)) {
    let p = t.parent;
    let skip = false;
    while (p) {
      if (p.name && ['script', 'style', 'svg', 'textarea', 'head'].includes(p.name)) { skip = true; break; }
      p = p.parent;
    }
    if (skip) continue;
    const before = decodeHTML(t.value ?? '');
    if (!matchesServicePricing(normalize(before))) continue;
    const after = withoutCompanyFees(before);
    if (after.trim() && !mentionsCompanyFees(after)) t.value = esc(after);
  }

  // Rename pricing headings without removing the useful sections that follow them.
  for (const h of all(root, (x) => headingLevel(x) > 1)) {
    const before = txt(h);
    if (!before || !matchesServicePricing(before)) continue;
    const after = withoutCompanyFees(before);
    if (after && !mentionsCompanyFees(after)) {
      // Preserve the heading's identifier for links and tables of contents.
      const id = h.attributes?.id;
      setText(h, after);
      if (id) h.attributes.id = id;
    }
  }

  for (const p of all(root, (x) => x.name === 'p' && classesOf(x).includes('eyebrow') && txt(x) === 'Pricing')) {
    const next = els(p.parent).find((x) => headingLevel(x) > 0);
    if (next && txt(next) === 'Government and laboratory fees') setText(p, 'Applicable fees');
  }

  // Remove price statistics and keep the remaining statistics evenly distributed.
  for (const dl of all(root, (x) => x.name === 'dl')) {
    for (const item of els(dl)) {
      const value = txt(item);
      if (/^₹\s*3,999\s*\/\s*All Inclusive$/i.test(value)) {
        const values = els(item).filter((x) => x.name === 'dd');
        if (values.length === 2) {
          setText(values[0], 'Expert');
          setText(values[1], 'Documentation support');
        } else remove(item);
      } else if (/^PAN India\s*One Pricing$/i.test(value)) {
        const label = els(item).find((x) => txt(x) === 'One Pricing');
        if (label) setText(label, 'Service coverage');
      }
    }
  }

  // Keep the service and timeline columns of the SDS authoring price table.
  for (const table of all(root, (x) => x.name === 'table')) {
    const rows = all(table, (x) => x.name === 'tr');
    const cells = els(rows[0]).filter((c) => c.name === 'td' || c.name === 'th');
    const column = cells.findIndex((c) => /^indicative fee\s*\(INR\)$/i.test(txt(c)));
    if (column > 0 && all(table, (x) => x.name === 'tr').some((r) => /single-market SDS/i.test(txt(r)))) {
      for (const row of rows) {
        const rowCells = els(row).filter((c) => c.name === 'td' || c.name === 'th');
        if (rowCells.length === cells.length) remove(rowCells[column]);
      }
    }
  }

  // Remove table columns dedicated to consulting fees.
  for (const table of all(root, (n) => n.name === 'table')) {
    const rows = all(table, (n) => n.name === 'tr');
    const header = rows[0];
    const cells = els(header).filter((c) => c.name === 'td' || c.name === 'th');
    const columns = cells.map((c, i) => i > 0 && isFeeLabel(txt(c)) ? i : -1).filter((i) => i >= 0);
    if (columns.length) {
      for (const row of rows) {
        const rowCells = els(row).filter((c) => c.name === 'td' || c.name === 'th');
        if (rowCells.length === cells.length) for (const i of columns) remove(rowCells[i]);
      }
    }
  }

  // Remove complete rows, list items and cards whose subject is a consulting fee.
  for (const n of all(root, (x) => ['tr', 'li', 'article', 'details', 'div'].includes(x.name ?? ''))) {
    if (!attached(n, root)) continue;
    const children = els(n);
    if (n.name === 'tr') {
      const first = children.find((c) => c.name === 'td' || c.name === 'th');
      if (first && isFeeLabel(txt(first))) remove(n);
      continue;
    }
    if (n.name === 'li') {
      const s = txt(n);
      const first = children[0];
      const label = s.split(/[:–—]/)[0];
      if ((label.length < s.length && isFeeLabel(label)) || (first && ['strong', 'b', 'h3', 'h4', 'h5'].includes(first.name ?? '') && isFeeLabel(txt(first)))) {
        remove(n);
        continue;
      }
      if (first?.name === 'p' && els(first)[0] && ['strong', 'b'].includes(els(first)[0].name ?? '') && isFeeLabel(txt(els(first)[0]))) {
        remove(n);
        continue;
      }
      if (first?.name === 'div' && els(first)[0] && ['strong', 'b', 'h3', 'h4'].includes(els(first)[0].name ?? '') && isFeeLabel(txt(els(first)[0])) && s.length < 220) {
        remove(n);
        continue;
      }
      if (isFeeLabel(s)) {
        remove(n);
        continue;
      }
    }
    if (n.name === 'details') {
      const summary = children.find((c) => c.name === 'summary');
      if (summary && mentionsCompanyFees(txt(summary)) && !withoutCompanyFees(txt(summary))) remove(n);
      continue;
    }
    if (n.name === 'article' || n.name === 'div') {
      const dt = children.find((c) => c.name === 'dt');
      if (dt && isFeeLabel(txt(dt))) {
        remove(n);
        continue;
      }
      const heading = children.find((c) => /^h[3-6]$/.test(c.name ?? '') || c.name === 'strong');
      if (heading && isFeeLabel(txt(heading)) && txt(n).length < 1000 && !all(n, (x) => x.name === 'form').length) {
        remove(n);
      }
    }
  }

  // Remove sections that only describe consulting fees, including any prices listed below them.
  for (const h of all(root, (n) => headingLevel(n) > 1)) {
    if (!attached(h, root) || !isFeeLabel(txt(h))) continue;
    // Keep rewritten FAQ questions consistent with their structured data.
    if (h.parent?.name === 'summary' || h.parent?.name === 'dt') {
      const rewritten = withoutCompanyFees(txt(h)).trim();
      if (rewritten.endsWith('?') && !mentionsCompanyFees(rewritten)) {
        setText(h, rewritten);
        continue;
      }
    }
    const level = headingLevel(h);
    const p = h.parent;
    if (!p?.children) continue;
    const index = p.children.indexOf(h);
    let end = index + 1;
    while (end < p.children.length) {
      const next = p.children[end];
      const nextLevel = next.type === 1 ? headingLevel(next) : 0;
      if (nextLevel && nextLevel <= level) break;
      if (next.type === 1 && all(next, (x) => x.name === 'form' || (headingLevel(x) > 0 && headingLevel(x) <= level)).length) break;
      end++;
    }
    // Only remove following content when the heading is inside editorial content.
    const editorial = (p.name === 'div' || p.name === 'article') && !classesOf(p).includes('container-page');
    if (editorial && end > index + 1 && p.children.slice(index + 1, end).every((x) => x.type !== 1 || ['p', 'ul', 'ol', 'table', 'blockquote', 'div'].includes(x.name ?? ''))) {
      const removed = p.children.slice(index, end);
      if (removed.map(txt).join(' ').length < 4000) {
        const anchors = removed.flatMap((x) => all(x, (y) => !!y.attributes?.id)).map((x) => ({
          type: 1, name: 'span', attributes: { id: x.attributes.id }, children: [], parent: p,
        } as N));
        p.children.splice(index, end - index, ...anchors);
        continue;
      }
    }
    setText(h, 'How we can help');
  }

  // Rewrite text blocks, including sentences split across inline elements.
  const visit = (n: N) => {
    if (n.type !== 0 && n.type !== 1) return;
    if (n.type === 1 && SKIP.has(n.name ?? '')) return;
    if (n.type === 1 && onlyInline(n)) {
      rewriteBlock(n);
      return;
    }
    // Handle consecutive inline nodes inside a container that also contains block elements.
    let group: N[] = [];
    const flush = () => {
      if (!group.length) return;
      const current = group;
      group = [];
      const combined = normalize(current.map(plain).join('')).trim();
      if (!combined || !mentionsCompanyFees(combined)) return;
      const wrapper: N = { type: 1, name: 'div', attributes: {}, children: current, parent: n };
      current.forEach((c) => { c.parent = wrapper; });
      rewriteBlock(wrapper);
      const at = n.children!.indexOf(current[0]);
      const replacement = wrapper.children ?? [];
      replacement.forEach((c) => { c.parent = n; });
      if (at >= 0) n.children!.splice(at, current.length, ...replacement);
      else {
        // The original nodes are contiguous; locate the group by identity if needed.
        const start = n.children!.findIndex((c) => current.includes(c));
        if (start >= 0) {
          const count = n.children!.filter((c) => current.includes(c)).length;
          n.children!.splice(start, count, ...replacement);
        }
      }
    };
    for (const c of [...(n.children ?? [])]) {
      if (c.type === 2 || (c.type === 1 && INLINE.has(c.name ?? '') && onlyInline(c))) group.push(c);
      else {
        flush();
        if (c.type === 1) visit(c);
      }
    }
    flush();
  };
  const body = all(root, (n) => n.name === 'body')[0];
  visit(body ?? root);

  // Clean metadata, accessible labels and embedded data.
  for (const n of all(root, () => true)) {
    if (n.name === 'title') {
      const before = txt(n);
      if (mentionsCompanyFees(before)) setText(n, withoutCompanyFees(before) || 'Instacertify');
    }
    if (n.name === 'script') {
      const type = n.attributes?.type ?? '';
      const raw = (n.children ?? []).map((c) => c.value ?? '').join('');
      if ((type === 'application/ld+json' || type === 'application/json') && raw) {
        try {
          const data = JSON.parse(raw);
          const cleaned = cleanData(data);
          const next = JSON.stringify(cleaned).replace(/</g, '\\u003c');
          if (JSON.stringify(data) !== JSON.stringify(cleaned)) {
            n.children = [{ type: 2, value: next, attributes: {}, parent: n }];
          }
        } catch { /* Leave non-JSON scripts unchanged. */ }
      }
      continue;
    }
    for (const key of ['content', 'title', 'alt', 'aria-label', 'placeholder', 'data-title', 'data-description']) {
      const value = n.attributes?.[key];
      if (!value) continue;
      const decoded = decodeHTML(value);
      if (mentionsCompanyFees(decoded)) {
        const next = withoutCompanyFees(decoded);
        n.attributes[key] = esc(next || (n.name === 'meta' ? 'Contact Instacertify to discuss your product requirements, documents and next steps.' : ''));
      }
    }
    // Data attributes can contain JSON used by interactive components.
    for (const [key, value] of Object.entries(n.attributes ?? {})) {
      if (!key.startsWith('data-') || !value || !/^\s*[\[{]/.test(decodeHTML(value))) continue;
      try {
        const data = JSON.parse(decodeHTML(value));
        const cleaned = cleanData(data);
        if (JSON.stringify(data) !== JSON.stringify(cleaned)) n.attributes[key] = esc(JSON.stringify(cleaned));
      } catch { /* Not JSON. */ }
    }
  }

  // Correct counts and numbering left behind when a consulting-fee component is removed.
  const introductory = all(root, (n) => n.name === 'p' && /\b(?:divided|segmented|split|broken)\s+into\s+(?:two|three|four)\s+(?:primary\s+|main\s+)?(?:components|parts)\s*:?\s*$/i.test(txt(n)));
  for (const p of introductory) {
    for (const t of allText(p)) {
      const before = decodeHTML(t.value ?? '');
      const after = before
        .replace(/\bis\s+(?:typically\s+|generally\s+)?(?:divided|segmented|split|broken)\s+into\s+(?:two|three|four)\s+(?:primary\s+|main\s+)?(?:components|parts)/i, 'includes the following components')
        .replace(/\bare\s+(?:typically\s+|generally\s+)?(?:divided|segmented|split|broken)\s+into\s+(?:two|three|four)\s+(?:primary\s+|main\s+)?(?:components|parts)/i, 'include the following components');
      if (after !== before) t.value = esc(after);
    }
  }
  for (const table of all(root, (n) => n.name === 'table')) {
    const firstCells = all(table, (n) => n.name === 'tr').map((r) => els(r).find((c) => c.name === 'td' || c.name === 'th')).filter((c): c is N => !!c);
    const numbered = firstCells.filter((c) => /^\d+\.\s/.test(txt(c)));
    if (numbered.length && /^2\.\s/.test(txt(numbered[0])) && /laboratory|testing|government|notified body/i.test(txt(numbered[0]))) {
      numbered.forEach((c, i) => {
        const t = allText(c).find((x) => decodeHTML(x.value ?? '').trim());
        if (t) t.value = esc(decodeHTML(t.value ?? '').replace(/^\s*\d+\.\s*/, `${i + 1}. `));
      });
    }
  }

  // Remove empty lists left behind by removed items.
  for (const n of initiallyPopulated) {
    if (attached(n, root) && !els(n).length && !txt(n)) remove(n);
  }
  return renderSync(root as Parameters<typeof renderSync>[0]);
}

/** Filter public search indexes and other structured files without changing array positions. */
export function withoutCompanyFeesData(value: unknown, key = ''): unknown {
  if (typeof value === 'string') {
    if (['url', 'u', '@id', 'id', 'href', 'src', 'image'].includes(key)) return value;
    if (/<[a-z][^>]*>/i.test(value) && mentionsCompanyFees(decodeHTML(value.replace(/<[^>]+>/g, ' ')))) return withoutCompanyFeesHtml(value);
    return withoutCompanyFees(value);
  }
  if (Array.isArray(value)) return value.map((item) => withoutCompanyFeesData(item, key));
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, withoutCompanyFeesData(v, k)]));
  }
  return value;
}

/** Avoid parsing pages that cannot contain a reference to company fees. */
export function mayMentionCompanyFees(html: string): boolean {
  const body = html.replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, '');
  const decoded = decodeHTML(body.replace(/<[^>]+>/g, ' ')) + ' ' + decodeHTML(body.match(/<script\b[^>]*type="application\/(?:ld\+)?json"[^>]*>[\s\S]*?<\/script>/gi)?.join(' ') ?? '');
  if (mentionsCompanyFees(decoded)) return true;
  if (/\b(?:consultancy|consulting|consulting and documentation|project management and documentation|professional assistance|AIR\s*\/\s*consultant|gap assessment and documentation support|authori[sz]ed representative\s*\/\s*notification service|indonesian representative\s*\/\s*registration service|documentation charges|indicative fee)\b/i.test(decoded)) {
    const root = parse(html) as unknown as N;
    for (const n of all(root, (x) => x.name === 'tr' || x.name === 'li')) {
      const cells = els(n).filter((c) => c.name === 'td' || c.name === 'th');
      if (n.name === 'tr') {
        if (SERVICE_PRICING_LABEL.test(txt(cells[0])) && /₹|\$|\bINR\b|\bUSD\b|\bSAR\b|\d[\d,]*\s*[-–]\s*\d|quoted per/i.test(cells.slice(1).map(txt).join(' ')) && !/assistance|subsid/i.test(cells.slice(1).map(txt).join(' '))) return true;
        if (cells.some((c) => /^indicative fee\s*\(INR\)$/i.test(txt(c))) && /single-market SDS/i.test(decoded)) return true;
      } else if (SERVICE_PRICING_LABEL.test(txt(n)) && /fees?|charges?|costs?/i.test(els(n.parent).filter((x) => x !== n).map(txt).join(' '))) return true;
    }
  }
  for (const m of body.matchAll(/\s(?:content|title|alt|aria-label|placeholder|data-[\w-]+)="([^"]*)"/gi)) {
    if (mentionsCompanyFees(decodeHTML(m[1]))) return true;
  }
  return false;
}
