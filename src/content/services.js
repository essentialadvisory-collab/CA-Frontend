// Public service pages (/services/<slug>). Each page is prerendered for search engines and
// AI assistants, and its FAQs are published as FAQPage structured data — keep answers factual.

export const SERVICES = [
  {
    id: 'tax',
    slug: 'tax-gst-consulting',
    name: 'Tax & GST Consulting',
    h1: 'Hire a Professional for GST & Tax Consulting',
    title: 'Hire a CA for GST, Income Tax & Audit | RightPro',
    description:
      'Get proposals from experienced Chartered Accountants for GST registration, GST returns, GST notices, income tax, TDS and audits. Compare fees and profiles on RightPro.',
    professionals: 'tax professionals, GST practitioners and accounting experts',
    intro: [
      'Tax and GST work is where most Indian businesses first need an expert: registering correctly, filing on time, and answering notices before they turn into demands.',
      'On RightPro you describe what you need once — for example "reply to a GST notice for FY 2023-24" — and experienced tax professionals send proposals with their approach and fee, so you can compare before you hire.',
    ],
    includes: [
      { title: 'GST registration', text: 'New registration, amendments, additional places of business and cancellation or revocation.' },
      { title: 'GST returns', text: 'Monthly or quarterly GSTR-1 and GSTR-3B, annual GSTR-9/9C and input tax credit reconciliation.' },
      { title: 'GST notices & audits', text: 'Replies to scrutiny, mismatch and show-cause notices, departmental audits and appeals.' },
      { title: 'Income tax', text: 'Business and individual returns, advance tax, tax planning and replies to income tax notices.' },
      { title: 'TDS / TCS compliance', text: 'Deduction, deposit, quarterly returns and correction of TDS/TCS defaults.' },
      { title: 'Audit & accounting', text: 'Statutory audit, tax audit, internal audit, bookkeeping and financial statements.' },
    ],
    whenToHire: [
      'You received a GST or income tax notice and the reply date is approaching.',
      'Your turnover is crossing the GST registration threshold or you are starting inter-state sales.',
      'Your books, GST returns and bank statements do not reconcile.',
      'You need a tax audit or statutory audit for the financial year.',
    ],
    example: 'I need a CA to reply to a GST notice for my business',
    faqs: [
      {
        q: 'Who can help me with a GST notice?',
        a: 'A Chartered Accountant or an experienced GST practitioner can read the notice, reconcile your returns and books, draft the reply and file it on the GST portal before the due date stated in the notice. On RightPro you can get proposals from several of them and compare their approach and fees.',
      },
      {
        q: 'Can I hire a CA only for GST return filing?',
        a: 'Yes. You can post a requirement for monthly or quarterly GST returns only, or combine it with bookkeeping, TDS and income tax — professionals quote for exactly the scope you describe.',
      },
      {
        q: 'How do I compare CA fees on RightPro?',
        a: 'Post your requirement once. Each professional who bids sends a proposal with their fee, timeline and approach, and you can see their profile and experience side by side before choosing.',
      },
      {
        q: 'Do I need a CA for a tax audit?',
        a: 'Yes. A tax audit under the Income-tax Act must be carried out and reported by a practising Chartered Accountant.',
      },
    ],
    related: ['company-registration', 'funding-finance', 'business-consulting'],
    guides: ['how-to-reply-to-gst-notice', 'gst-registration-guide', 'how-to-choose-a-ca'],
  },
  {
    id: 'legal',
    slug: 'legal-services',
    name: 'Legal Services',
    h1: 'Hire a Professional for Your Business',
    title: 'Hire a Business Lawyer: Contracts & Disputes | RightPro',
    description:
      'Find experienced lawyers for contracts, legal notices, recovery, disputes, trademarks and compliance. Post your requirement and compare proposals on RightPro.',
    professionals: 'legal professionals, corporate advisors and legal consultants',
    intro: [
      'Every business eventually needs a legal professional — to draft a contract that protects it, to send or answer a legal notice, to recover money or to protect its brand.',
      'Describe the legal help you need on RightPro and experienced professionals send proposals with their approach and fee, so you can choose the right fit for the matter.',
    ],
    includes: [
      { title: 'Contracts & agreements', text: 'Drafting and review of vendor, client, service, NDA, employment and partnership agreements.' },
      { title: 'Legal notices', text: 'Drafting, sending and replying to legal notices, including payment recovery notices.' },
      { title: 'Disputes & litigation', text: 'Commercial disputes, arbitration, consumer matters and representation before courts and tribunals.' },
      { title: 'Trademarks & IP', text: 'Trademark search, filing, objections and oppositions, copyright and brand protection.' },
      { title: 'Corporate legal', text: 'Shareholder agreements, due diligence, policies and regulatory compliance.' },
      { title: 'Property & leases', text: 'Lease and leave-and-licence agreements and title verification for business premises.' },
    ],
    whenToHire: [
      'You are signing a contract with a new client, vendor or partner.',
      'A customer has not paid and you want to send a recovery notice.',
      'You received a legal notice or a court summons.',
      'You want to register and protect your brand name or logo.',
    ],
    example: 'I need a lawyer to draft a service agreement for my business',
    faqs: [
      {
        q: 'Can I hire a lawyer online for contract drafting?',
        a: 'Yes. Share what the contract is for and the key terms; lawyers on RightPro send proposals with the scope, timeline and fee, and you can discuss changes before you hire.',
      },
      {
        q: 'What should I do if I receive a legal notice?',
        a: 'Do not ignore it. Note the reply deadline, collect the related documents and have a lawyer review it and draft a reply. You can post the requirement on RightPro to get proposals quickly.',
      },
      {
        q: 'Can RightPro help with trademark registration?',
        a: 'Yes. Trademark attorneys and IP lawyers on RightPro can run a search, file the application and handle objections or oppositions.',
      },
      {
        q: 'How are lawyers chosen on RightPro?',
        a: 'You choose. Matched lawyers submit proposals and you compare their experience, approach and fees before selecting one.',
      },
    ],
    related: ['company-registration', 'business-consulting', 'hr-recruitment'],
    guides: ['how-to-choose-a-ca', 'private-limited-vs-llp-vs-opc'],
  },
  {
    id: 'company',
    slug: 'company-registration',
    name: 'Company Registration',
    h1: 'Company Registration & ROC Compliance',
    title: 'Company Registration & ROC Compliance in India | RightPro',
    description:
      'Register a Private Limited Company, LLP or OPC and stay compliant with ROC filings. Compare proposals from experienced Company Secretaries and CAs on RightPro.',
    professionals: 'corporate compliance and secretarial professionals',
    intro: [
      'Choosing the right structure and registering it correctly sets up everything that follows — bank accounts, funding, tax and annual compliance.',
      'Professionals on RightPro handle incorporation and the yearly ROC filings that keep your company or LLP in good standing. Post your requirement and compare their proposals.',
    ],
    includes: [
      { title: 'Private Limited Company', text: 'Name approval, DSC, DIN, SPICe+ incorporation, PAN and TAN.' },
      { title: 'LLP registration', text: 'Name reservation, incorporation and the LLP agreement.' },
      { title: 'One Person Company', text: 'OPC incorporation for solo founders, including nominee details.' },
      { title: 'Annual ROC compliance', text: 'Financial statements and annual return filings, board and general meetings, statutory registers.' },
      { title: 'Changes & events', text: 'Director and shareholder changes, share allotment, registered office shift and capital increase.' },
      { title: 'Closure & conversion', text: 'Strike-off, LLP closure and conversion between structures.' },
    ],
    whenToHire: [
      'You are starting a business and need to choose between a Private Limited Company, LLP or OPC.',
      'Your company has annual filings due or has missed past filings.',
      'You are adding a director, allotting shares or raising capital.',
      'You want to close a company or LLP that is no longer operating.',
    ],
    example: 'I want to register a private limited company',
    faqs: [
      {
        q: 'Who can register a company for me?',
        a: 'Company Secretaries and Chartered Accountants regularly handle incorporation with the Ministry of Corporate Affairs. On RightPro you can compare their proposals, timelines and fees.',
      },
      {
        q: 'Should I register a Private Limited Company or an LLP?',
        a: 'A Private Limited Company suits businesses planning to raise equity funding or issue shares to employees; an LLP suits professional firms and partnerships that want limited liability with lighter compliance. Our guide on Private Limited vs LLP vs OPC explains the differences.',
      },
      {
        q: 'What annual filings does a private limited company have?',
        a: 'At minimum, its financial statements (Form AOC-4) and annual return (Form MGT-7 or MGT-7A) with the Registrar of Companies, plus board meetings, an annual general meeting and income tax filings.',
      },
      {
        q: 'Can I get help with missed ROC filings?',
        a: 'Yes. Company Secretaries on RightPro can review what was missed, file the pending forms with additional fees and advise on any condonation or compounding needed.',
      },
    ],
    related: ['tax-gst-consulting', 'legal-services', 'funding-finance'],
    guides: ['how-to-register-a-company-in-india', 'private-limited-vs-llp-vs-opc', 'annual-roc-compliance-checklist'],
  },
  {
    id: 'funding',
    slug: 'funding-finance',
    name: 'Funding & Finance',
    h1: 'Business Funding & Finance Experts',
    title: 'Business Loans, Funding, Valuation & CFO Services | RightPro',
    description:
      'Get help with business loans, project reports, valuations, investor readiness and virtual CFO services from experienced finance professionals on RightPro.',
    professionals: 'Chartered Accountants, CFOs, valuers and funding advisors',
    intro: [
      'Raising money — from a bank, a government scheme or investors — goes faster with clean numbers, a credible plan and someone who knows what lenders and investors look for.',
      'Post your funding or finance requirement on RightPro and experienced finance professionals send proposals covering the work, timeline and fee.',
    ],
    includes: [
      { title: 'Loans & working capital', text: 'Term loans, working capital limits, MSME loans and loan documentation.' },
      { title: 'Project reports & CMA data', text: 'Detailed project reports and CMA data for bank loan applications.' },
      { title: 'Valuation', text: 'Business and share valuation for fundraising, transfers and compliance.' },
      { title: 'Investor readiness', text: 'Financial models, pitch support and due-diligence preparation.' },
      { title: 'Virtual CFO', text: 'Budgeting, cash-flow management, MIS reports and financial controls.' },
      { title: 'Government schemes', text: 'Guidance on eligibility and applications for relevant schemes and subsidies.' },
    ],
    whenToHire: [
      'You are applying for a bank loan and need a project report or CMA data.',
      'You are preparing to raise funds from investors.',
      'You need a valuation report for a share issue or transfer.',
      'You want regular financial oversight without a full-time CFO.',
    ],
    example: 'I need a project report for a business loan',
    faqs: [
      {
        q: 'Who prepares a project report for a bank loan?',
        a: 'Usually a Chartered Accountant or finance consultant prepares the project report and CMA data that banks ask for. You can compare proposals from them on RightPro.',
      },
      {
        q: 'What is a virtual CFO?',
        a: 'A virtual CFO is an experienced finance professional who works part-time or on retainer to handle budgeting, cash flow, reporting and investor or lender communication.',
      },
      {
        q: 'Does RightPro lend money?',
        a: 'No. RightPro connects you with finance professionals who help you prepare for and apply to lenders, schemes and investors.',
      },
    ],
    related: ['tax-gst-consulting', 'business-consulting', 'company-registration'],
    guides: ['how-to-choose-a-ca'],
  },
  {
    id: 'hr',
    slug: 'hr-recruitment',
    name: 'HR & Recruitment',
    h1: 'HR, Payroll & Recruitment Support',
    title: 'HR, Payroll, PF/ESI & Recruitment Services | RightPro',
    description:
      'Find HR consultants for recruitment, payroll, PF and ESI compliance, HR policies and labour law advice. Compare proposals from experienced professionals on RightPro.',
    professionals: 'HR consultants, recruiters, payroll specialists and labour law advisors',
    intro: [
      'As a team grows, hiring, payroll and labour compliance take more time than most founders have.',
      'Describe your HR need on RightPro and experienced HR professionals send proposals so you can pick the right partner.',
    ],
    includes: [
      { title: 'Recruitment', text: 'Hiring for specific roles, screening and interview coordination.' },
      { title: 'Payroll', text: 'Monthly payroll processing, payslips and salary structuring.' },
      { title: 'PF, ESI & labour compliance', text: 'Registrations, monthly contributions, returns and inspections.' },
      { title: 'HR policies', text: 'Employee handbooks, leave, appraisal and POSH policies.' },
      { title: 'Employment documents', text: 'Offer letters, appointment letters and employment agreements.' },
      { title: 'HR advisory', text: 'Organisation design, performance management and exits.' },
    ],
    whenToHire: [
      'You are hiring for several roles and need help sourcing candidates.',
      'Your headcount now requires PF or ESI registration.',
      'You need employee policies or a handbook.',
    ],
    example: 'I need help setting up payroll and PF/ESI compliance',
    faqs: [
      {
        q: 'Can I outsource payroll and PF/ESI compliance?',
        a: 'Yes. Payroll specialists and HR consultants on RightPro can run monthly payroll, deposit contributions and file returns for you.',
      },
      {
        q: 'Can RightPro help me hire employees?',
        a: 'Yes. Post a recruitment requirement and recruiters on RightPro send proposals for sourcing and screening candidates for your roles.',
      },
    ],
    related: ['legal-services', 'business-consulting', 'tax-gst-consulting'],
    guides: [],
  },
  {
    id: 'it',
    slug: 'it-technology',
    name: 'IT & Technology',
    h1: 'IT & Technology Services for Businesses',
    title: 'Website, Software & IT Consulting for Businesses | RightPro',
    description:
      'Hire experienced IT professionals for websites, custom software, ERP and accounting systems, cloud and cybersecurity. Post your requirement on RightPro.',
    professionals: 'Developers, IT consultants and technology firms',
    intro: [
      'The right technology saves time across the business — but choosing who should build or set it up is hard without comparing options.',
      'Share your technology requirement on RightPro and receive proposals from experienced IT professionals with their approach and price.',
    ],
    includes: [
      { title: 'Websites', text: 'Business websites, landing pages and e-commerce stores.' },
      { title: 'Custom software', text: 'Web and mobile applications built for your workflow.' },
      { title: 'ERP & accounting systems', text: 'Selection, setup and migration of ERP and accounting software.' },
      { title: 'Cloud & infrastructure', text: 'Cloud setup, email, backups and IT support.' },
      { title: 'Cybersecurity', text: 'Security reviews, access controls and data protection practices.' },
      { title: 'IT consulting', text: 'Technology strategy and vendor evaluation.' },
    ],
    whenToHire: [
      'You need a new website or want to rebuild an old one.',
      'You want to automate a manual process with software.',
      'You are moving to a new accounting or ERP system.',
    ],
    example: 'I need a website for my business',
    faqs: [
      {
        q: 'How do I compare quotes for a website or software project?',
        a: 'Describe what you need once on RightPro; professionals reply with proposals that include scope, timeline and price, which you can compare side by side.',
      },
      {
        q: 'Can I hire for a small IT task?',
        a: 'Yes. Requirements can be as small as fixing a website issue or as large as a full software build.',
      },
    ],
    related: ['marketing-branding', 'business-consulting', 'hr-recruitment'],
    guides: [],
  },
  {
    id: 'consulting',
    slug: 'business-consulting',
    name: 'Business Consulting',
    h1: 'Business Consultants for Strategy & Growth',
    title: 'Business Consultants for Strategy & Growth | RightPro',
    description:
      'Work with experienced business consultants on strategy, operations, process improvement, market entry and growth. Compare proposals on RightPro.',
    professionals: 'Management consultants and industry experts',
    intro: [
      'An experienced outside view helps when a business is growing, entering a new market or fixing operations that no longer scale.',
      'Post your challenge on RightPro and seasoned consultants send proposals explaining how they would approach it.',
    ],
    includes: [
      { title: 'Strategy', text: 'Business plans, growth strategy and new market entry.' },
      { title: 'Operations', text: 'Process improvement, SOPs and cost reduction.' },
      { title: 'Market research', text: 'Customer, competitor and feasibility studies.' },
      { title: 'Family business & succession', text: 'Governance, succession planning and restructuring.' },
      { title: 'Export & import', text: 'IEC, export procedures and international expansion.' },
      { title: 'Startup advisory', text: 'Business model, pricing, unit economics and go-to-market.' },
    ],
    whenToHire: [
      'Growth has stalled and you want an outside diagnosis.',
      'You are planning a new product, location or market.',
      'Operations depend on a few people and need documented processes.',
    ],
    example: 'I need a consultant to prepare a business plan',
    faqs: [
      {
        q: 'What does a business consultant do?',
        a: 'A business consultant studies a specific problem — growth, operations, costs or a new market — and recommends and helps implement a plan.',
      },
      {
        q: 'How do I find the right consultant?',
        a: 'Describe the problem and the outcome you want on RightPro. Consultants with relevant experience send proposals, and you compare their background and approach before hiring.',
      },
    ],
    related: ['funding-finance', 'marketing-branding', 'tax-gst-consulting'],
    guides: [],
  },
  {
    id: 'marketing',
    slug: 'marketing-branding',
    name: 'Marketing & Branding',
    h1: 'Marketing & Branding Experts',
    title: 'Digital Marketing, SEO & Branding Services | RightPro',
    description:
      'Hire experienced marketing professionals for branding, digital marketing, SEO, social media and content. Post your requirement and compare proposals on RightPro.',
    professionals: 'Marketing consultants, agencies, designers and content specialists',
    intro: [
      'Good marketing makes the right customers aware of you; good branding makes them remember and trust you.',
      'Share your marketing goal on RightPro and experienced marketers send proposals with a plan and budget.',
    ],
    includes: [
      { title: 'Branding', text: 'Name, logo, brand identity and brand guidelines.' },
      { title: 'Digital marketing', text: 'Paid ads on search and social platforms and performance marketing.' },
      { title: 'SEO', text: 'Technical SEO, content and local search visibility.' },
      { title: 'Social media', text: 'Content calendars, posting and community management.' },
      { title: 'Content & design', text: 'Brochures, presentations, videos and website copy.' },
      { title: 'Marketing strategy', text: 'Positioning, channel planning and campaign measurement.' },
    ],
    whenToHire: [
      'You are launching a new business or product.',
      'Your website gets little traffic or few enquiries.',
      'You need a consistent brand identity across materials.',
    ],
    example: 'I need digital marketing for my business',
    faqs: [
      {
        q: 'Can I hire a marketing expert for a single campaign?',
        a: 'Yes. Post the campaign goal, timeline and budget; marketers on RightPro propose a plan and fee for just that campaign.',
      },
      {
        q: 'Can RightPro help with SEO for my website?',
        a: 'Yes. SEO specialists on RightPro can audit your site and propose technical fixes, content and local search improvements.',
      },
    ],
    related: ['it-technology', 'business-consulting', 'legal-services'],
    guides: [],
  },
];

export const SERVICES_BY_SLUG = Object.fromEntries(SERVICES.map((s) => [s.slug, s]));
export const SERVICE_SLUG_BY_ID = Object.fromEntries(SERVICES.map((s) => [s.id, s.slug]));
