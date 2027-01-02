// Public guides (/guides/<slug>). Each opens with a direct answer (for answer engines), then detail.
// Keep facts general and current; update `updated` whenever a guide is revised.

export const GUIDES_AUTHOR = 'RightPro Editorial Team';

export const GUIDES = [
  {
    slug: 'how-to-reply-to-gst-notice',
    title: 'How to Reply to a GST Notice: Step-by-Step Guide | RightPro',
    h1: 'How to Reply to a GST Notice',
    description:
      'What a GST notice means, the common notice types (ASMT-10, DRC-01, REG-17, GSTR-3A) and a step-by-step process to reply on the GST portal before the due date.',
    updated: '2026-12-29',
    service: 'tax-gst-consulting',
    answer:
      'Download the notice from the GST portal, note its type, reference number and reply due date, reconcile your returns (GSTR-1, GSTR-3B and GSTR-2B) with your books, prepare a written reply with supporting documents, and file it online in the same notice section before the due date. If the amounts are large or the notice is a show-cause notice, have a CA or GST practitioner prepare the reply.',
    sections: [
      {
        h: 'What is a GST notice?',
        paras: [
          'A GST notice is a formal communication from the GST department asking a registered person to explain a discrepancy, file a pending return, provide information or show cause why tax, interest or penalty should not be demanded. Every notice carries a reference number and a date by which you must respond.',
        ],
      },
      {
        h: 'Common types of GST notices',
        list: [
          'GSTR-3A — a default notice for not filing a return on time.',
          'ASMT-10 — scrutiny of returns that found discrepancies; you reply in Form ASMT-11.',
          'DRC-01A — intimation of tax ascertained before a show-cause notice is issued.',
          'DRC-01 — summary of a show-cause notice demanding tax, interest and penalty.',
          'REG-03 — asks for clarification or documents on a new registration application.',
          'REG-17 — show-cause notice for cancellation of registration.',
        ],
      },
      {
        h: 'Step-by-step: how to reply',
        list: [
          'Log in to the GST portal and open the notice (Services → User Services → View Notices and Orders).',
          'Note the notice type, reference number, tax period, the issue raised and the reply due date.',
          'Reconcile the period in question: compare GSTR-1, GSTR-3B and GSTR-2B with your sales and purchase registers and books of account.',
          'Collect supporting documents — invoices, e-way bills, ledgers, bank statements and payment challans.',
          'Draft a clear, point-by-point reply. If tax is genuinely short-paid, consider paying it with interest and mentioning the payment in the reply.',
          'File the reply in the same notice section of the portal, attach documents and save the acknowledgement.',
          'Attend the personal hearing if one is scheduled, and track the matter until an order is passed.',
        ],
      },
      {
        h: 'What happens if you ignore a GST notice?',
        paras: [
          'The officer can decide the matter without hearing you, raise a demand with interest and penalty, and in some cases cancel your GST registration. Replying on time — even to ask for more time with reasons — keeps your options open.',
        ],
      },
      {
        h: 'When should you get professional help?',
        paras: [
          'Get a CA or GST practitioner involved for show-cause notices, demands for large amounts, multiple tax periods, or when your books and returns do not reconcile. On RightPro you can post the notice details once and compare proposals from experienced professionals.',
        ],
      },
    ],
    faqs: [
      {
        q: 'How many days do I get to reply to a GST notice?',
        a: 'The reply period is stated on the notice itself and depends on the notice type — often 15 or 30 days. Always go by the date printed on your notice.',
      },
      {
        q: 'Can I reply to a GST notice myself?',
        a: 'Yes, for simple matters such as a late-filing notice. For scrutiny, show-cause or demand notices, a CA or GST practitioner is recommended.',
      },
      {
        q: 'Where do I find my GST notice?',
        a: 'On the GST portal under Services → User Services → View Notices and Orders, and usually also in the email registered with your GSTIN.',
      },
    ],
  },
  {
    slug: 'gst-registration-guide',
    title: 'GST Registration in India: Who Needs It & How | RightPro',
    h1: 'GST Registration in India: Who Needs It and How to Apply',
    description:
      'Who must register for GST, the turnover thresholds, cases where registration is compulsory, the documents you need and how to apply on the GST portal.',
    updated: '2026-12-29',
    service: 'tax-gst-consulting',
    answer:
      'You must register for GST when your aggregate turnover crosses the threshold — generally ₹40 lakh for suppliers of goods and ₹20 lakh for service providers (lower in some special category states) — or earlier in compulsory cases such as inter-state supply of goods or selling through e-commerce. You apply online on the GST portal with your PAN, Aadhaar, business address proof and bank details.',
    sections: [
      {
        h: 'Turnover thresholds',
        paras: [
          'Registration is required once aggregate turnover in a financial year exceeds the threshold for your state and type of supply. For most states the limit is ₹40 lakh for businesses that only supply goods and ₹20 lakh for service providers. Some special category states have lower limits (₹20 lakh for goods and ₹10 lakh for services). Confirm the current limit for your state before deciding.',
        ],
      },
      {
        h: 'When registration is compulsory regardless of turnover',
        list: [
          'Inter-state taxable supply of goods.',
          'Selling goods through an e-commerce platform, and e-commerce operators themselves.',
          'Persons liable to pay tax under reverse charge.',
          'Casual taxable persons and non-resident taxable persons.',
          'Input service distributors and persons required to deduct or collect tax at source under GST.',
        ],
      },
      {
        h: 'Documents you need',
        list: [
          'PAN of the business (or proprietor).',
          'Aadhaar and photographs of the proprietor, partners or directors.',
          'Proof of constitution — partnership deed, incorporation certificate or LLP agreement.',
          'Proof of principal place of business — electricity bill, rent agreement or ownership document, with a consent letter if the premises are not owned.',
          'Bank account details — cancelled cheque or bank statement.',
        ],
      },
      {
        h: 'How to apply',
        list: [
          'Go to the GST portal and start a new registration (Form GST REG-01) to get a Temporary Reference Number (TRN).',
          'Log in with the TRN, complete the application and upload documents.',
          'Complete Aadhaar authentication when prompted, then submit with OTP or digital signature to receive an ARN.',
          'Respond to any clarification request (Form REG-03) from the officer.',
          'Once approved, download your registration certificate with your GSTIN.',
        ],
      },
    ],
    faqs: [
      {
        q: 'Can I register for GST voluntarily below the threshold?',
        a: 'Yes. Voluntary registration lets you claim input tax credit and sell to GST-registered businesses, but you must then file returns regularly.',
      },
      {
        q: 'How long does GST registration take?',
        a: 'Usually a few working days when Aadhaar authentication is completed and documents are in order; it takes longer if the officer asks for clarification or a physical verification.',
      },
      {
        q: 'Is there a fee for GST registration?',
        a: 'The government does not charge a fee for GST registration. Professionals who file it for you charge for their service.',
      },
    ],
  },
  {
    slug: 'private-limited-vs-llp-vs-opc',
    title: 'Private Limited vs LLP vs OPC: Which to Choose? | RightPro',
    h1: 'Private Limited Company vs LLP vs OPC',
    description:
      'Compare a Private Limited Company, LLP and One Person Company on owners, liability, funding, compliance, audit and tax to choose the right structure for your business in India.',
    updated: '2026-12-29',
    service: 'company-registration',
    answer:
      'Choose a Private Limited Company if you plan to raise equity funding or offer ESOPs; an LLP if you are a professional firm or partnership that wants limited liability with lighter compliance; and a One Person Company if you are a single founder who wants limited liability and a company structure. All three are registered with the Ministry of Corporate Affairs.',
    table: {
      head: ['', 'Private Limited Company', 'LLP', 'One Person Company'],
      rows: [
        ['Law', 'Companies Act, 2013', 'LLP Act, 2008', 'Companies Act, 2013'],
        ['Minimum owners', '2 shareholders, 2 directors', '2 partners (2 designated partners)', '1 member plus a nominee'],
        ['Maximum owners', '200 members', 'No limit', '1 member'],
        ['Liability', 'Limited to shares', 'Limited to agreed contribution', 'Limited to shares'],
        ['Equity funding & ESOPs', 'Well suited', 'Not suited to equity investors', 'Must convert to raise equity from others'],
        ['Statutory audit', 'Always required', 'Only above ₹40 lakh turnover or ₹25 lakh contribution', 'Always required'],
        ['Compliance load', 'Highest', 'Lowest', 'Moderate'],
      ],
    },
    sections: [
      {
        h: 'Private Limited Company',
        paras: [
          'The default choice for startups and growing businesses. Ownership is in shares, which makes it easy to bring in investors, issue ESOPs and transfer ownership. It has the most compliance: board meetings, an annual general meeting, audited financial statements and annual returns with the Registrar of Companies.',
        ],
      },
      {
        h: 'Limited Liability Partnership (LLP)',
        paras: [
          'Combines the flexibility of a partnership with limited liability. Popular with CA, CS, legal and consulting firms and family businesses. Compliance is lighter — an annual statement of accounts (Form 8) and annual return (Form 11) — and an audit is needed only above the turnover or contribution limits. Equity investors generally prefer companies, so an LLP is less suited to venture funding.',
        ],
      },
      {
        h: 'One Person Company (OPC)',
        paras: [
          'Lets a single individual run a company with limited liability. A nominee must be named to take over if the member dies or becomes incapable. An OPC can be converted into a private limited company when you want to add shareholders.',
        ],
      },
      {
        h: 'Tax differences',
        paras: [
          'Companies can opt for a concessional income tax rate under section 115BAA, while LLPs are taxed at 30% (plus surcharge and cess) but profit shares received by partners are exempt in their hands. The better option depends on profits and how you plan to take money out of the business — a CA can model it for your numbers.',
        ],
      },
    ],
    faqs: [
      {
        q: 'Can an LLP be converted into a private limited company?',
        a: 'Yes. An LLP can be converted into a company under the Companies Act, 2013 by following the prescribed registration process.',
      },
      {
        q: 'Which structure is best for a startup that wants funding?',
        a: 'A Private Limited Company, because investors subscribe to shares and it supports ESOPs.',
      },
      {
        q: 'Which structure has the least compliance?',
        a: 'An LLP, especially when its turnover and contribution are below the audit limits.',
      },
    ],
  },
  {
    slug: 'how-to-register-a-company-in-india',
    title: 'How to Register a Company in India (SPICe+) | RightPro',
    h1: 'How to Register a Private Limited Company in India',
    description:
      'Step-by-step process to register a private limited company in India with SPICe+: DSC, name approval, documents, DIN, PAN and TAN, and what to do after incorporation.',
    updated: '2026-12-29',
    service: 'company-registration',
    answer:
      'Get digital signature certificates (DSC) for the proposed directors, reserve the company name, file the SPICe+ form with the MoA, AoA and AGILE-PRO-S on the MCA portal, and receive the Certificate of Incorporation with the company’s CIN, PAN and TAN. Then open a bank account, file the commencement of business declaration (INC-20A) within 180 days and appoint the first auditor within 30 days.',
    sections: [
      {
        h: 'Before you start',
        list: [
          'At least two directors (one resident in India) and two shareholders — the same people can be both.',
          'A registered office address in India.',
          'A proposed name that is not identical or too similar to an existing company or trademark.',
        ],
      },
      {
        h: 'Documents you need',
        list: [
          'PAN and Aadhaar of each director and shareholder (passport for foreign nationals).',
          'Address proof — a recent bank statement or utility bill.',
          'Passport-size photographs.',
          'Registered office proof — a utility bill not older than two months, plus a rent agreement or ownership document and a no-objection certificate from the owner.',
        ],
      },
      {
        h: 'Step-by-step process',
        list: [
          'Obtain a Class 3 digital signature certificate (DSC) for each proposed director and subscriber.',
          'Reserve the name through SPICe+ Part A (or the RUN service).',
          'Fill SPICe+ Part B with company details, directors (DIN is allotted in the form for new directors), capital and registered office.',
          'Attach the e-MoA (INC-33), e-AoA (INC-34) and AGILE-PRO-S (INC-35), which also covers GSTIN, EPFO, ESIC, professional tax and a bank account where applicable.',
          'Sign with DSCs, pay the government fees and stamp duty, and submit.',
          'Receive the Certificate of Incorporation with the CIN, along with the company PAN and TAN.',
        ],
      },
      {
        h: 'After incorporation',
        list: [
          'Open the company bank account and deposit the subscription money.',
          'File the declaration for commencement of business (INC-20A) within 180 days of incorporation.',
          'Hold the first board meeting and appoint the first auditor within 30 days.',
          'Issue share certificates to subscribers and set up statutory registers.',
          'Register for GST and other licences your business needs.',
        ],
      },
    ],
    faqs: [
      {
        q: 'Can one person register a private limited company?',
        a: 'No. A private limited company needs at least two directors and two shareholders. A single founder can register a One Person Company instead.',
      },
      {
        q: 'Is a physical office required to register a company?',
        a: 'You need a registered office address with valid proof; it can be a rented or owned premises, including a residence used with the owner’s consent.',
      },
      {
        q: 'Who can file company incorporation for me?',
        a: 'Company Secretaries and Chartered Accountants regularly prepare and certify incorporation filings. You can compare their proposals on RightPro.',
      },
    ],
  },
  {
    slug: 'annual-roc-compliance-checklist',
    title: 'Annual ROC Compliance Checklist for Pvt Ltd | RightPro',
    h1: 'Annual ROC Compliance Checklist for Private Limited Companies',
    description:
      'The yearly compliance a private limited company in India must complete: board meetings, AGM, AOC-4, MGT-7, ADT-1, DPT-3, MSME-1, director disclosures and income tax filings.',
    updated: '2026-12-29',
    service: 'company-registration',
    answer:
      'Every private limited company must hold board meetings and an annual general meeting (by 30 September for most companies), file its financial statements in Form AOC-4 within 30 days of the AGM and its annual return in Form MGT-7 or MGT-7A within 60 days of the AGM, and file its income tax return. Other filings such as ADT-1, DPT-3 and MSME-1 apply depending on the company’s situation.',
    sections: [
      {
        h: 'Meetings',
        list: [
          'Board meetings — at least four a year with no more than 120 days between two meetings (small companies and OPCs: at least one in each half of the year, at least 90 days apart).',
          'Annual general meeting — within six months of the end of the financial year, i.e. by 30 September for a March year end; the first AGM within nine months of the close of the first financial year.',
        ],
      },
      {
        h: 'Annual ROC filings',
        list: [
          'AOC-4 — financial statements, within 30 days of the AGM.',
          'MGT-7 / MGT-7A — annual return, within 60 days of the AGM (MGT-7A for small companies and OPCs).',
          'ADT-1 — intimation of auditor appointment, within 15 days of the meeting where the auditor is appointed.',
          'DPT-3 — return of deposits and outstanding loans not treated as deposits, by 30 June each year.',
          'MSME-1 — half-yearly return if payments to MSME suppliers are outstanding for more than 45 days.',
          'Director KYC — as required by the Ministry of Corporate Affairs for every director holding a DIN.',
        ],
      },
      {
        h: 'Disclosures and registers',
        list: [
          'Directors’ disclosure of interest (MBP-1) and non-disqualification (DIR-8) at the first board meeting of the financial year.',
          'Statutory registers of members, directors, charges and contracts kept up to date.',
        ],
      },
      {
        h: 'Tax filings',
        list: [
          'Statutory audit of financial statements by a Chartered Accountant.',
          'Income tax return, and tax audit report where applicable.',
          'TDS returns every quarter and GST returns as per your filing frequency.',
        ],
      },
      {
        h: 'What if a filing is missed?',
        paras: [
          'Late ROC forms attract additional fees — ₹100 per day per form for AOC-4 and MGT-7 — and continued default can lead to penalties and director disqualification. A Company Secretary can bring filings up to date and advise on any further steps.',
        ],
      },
    ],
    faqs: [
      {
        q: 'What is the due date for AOC-4 and MGT-7?',
        a: 'AOC-4 is due within 30 days of the AGM and MGT-7 or MGT-7A within 60 days of the AGM. With the AGM on 30 September, that is about 30 October and 29 November.',
      },
      {
        q: 'Does a company with no business still need to file?',
        a: 'Yes. Annual filings are required even if the company had no transactions, unless it has been struck off or obtained dormant status.',
      },
    ],
  },
  {
    slug: 'how-to-choose-a-ca',
    title: 'How to Choose the Right Chartered Accountants for Your Business | RightPro',
    h1: 'How to Choose the Right Chartered Accountants for Your Business',
    description:
      'A practical checklist to choose a CA: verify ICAI membership, match experience to your industry, agree scope and fees in writing, and compare proposals.',
    updated: '2026-12-29',
    service: 'tax-gst-consulting',
    answer:
      'Verify that the CA is a member of ICAI (and holds a certificate of practice for audit and attestation work), look for experience with businesses like yours, agree the scope, timelines and fee in writing, and compare at least two or three proposals before you decide.',
    sections: [
      {
        h: 'A checklist before you hire',
        list: [
          'Credentials — confirm ICAI membership through the ICAI member search; audits and certifications need a CA in practice.',
          'Relevant experience — industry, business size and the exact work you need (GST, audit, ROC, funding).',
          'Clear scope — what is included, what is extra, and who will actually do the work.',
          'Fees — fixed, monthly retainer or per filing, and what triggers extra charges.',
          'Timelines and communication — response times and how you will share documents.',
          'Written engagement — an engagement letter or proposal confirming all of the above.',
        ],
      },
      {
        h: 'Red flags',
        list: [
          'Promises of guaranteed outcomes with tax authorities.',
          'Requests to share your portal passwords without a clear reason or process.',
          'No written scope or fee confirmation.',
        ],
      },
      {
        h: 'How RightPro helps',
        paras: [
          'Post your requirement once and experienced CAs send proposals with their approach, timeline and fee. You can compare profiles side by side, ask questions, and track the engagement through to completion on RightPro.',
        ],
      },
    ],
    faqs: [
      {
        q: 'How do I verify a Chartered Accountant?',
        a: 'Use the member search on the ICAI website with the CA’s membership number to confirm their name and status.',
      },
      {
        q: 'Should I hire a CA on a retainer or per task?',
        a: 'A monthly retainer suits recurring work such as bookkeeping, GST and TDS; per-task fees suit one-off work such as a notice reply or registration.',
      },
    ],
  },
];

export const GUIDES_BY_SLUG = Object.fromEntries(GUIDES.map((g) => [g.slug, g]));
