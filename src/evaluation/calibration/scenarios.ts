/**
 * Calibration scenarios: realistic (not real-client) processes from different industries,
 * written the way business owners actually describe their work. Used as regression tests
 * so rule changes can be checked against a varied set of cases.
 */
import type { Answer } from '../../conversation/conversationState'
import type { QuestionId } from '../../conversation/questions'
import type { ProcessStep } from '../../processMap/processMapState'
import type { Recommendation } from '../types'

export interface CalibrationScenario {
  name: string
  answers: Record<QuestionId, Answer>
  /** Steps as a consultant would record them after reviewing the drafted map. */
  steps: ProcessStep[]
  /** What an experienced consultant would recommend for each step, in order. */
  expected: Recommendation[]
}

const text = (t: string): Answer => ({ text: t, choices: [] })
const choice = (c: string, note = ''): Answer => ({ text: note, choices: [c] })
const outcomes = (...c: string[]): Answer => ({ text: '', choices: c })

let n = 0
function step(name: string, description: string, responsible: string, inputs: string, outputs: string): ProcessStep {
  return { id: `cal-${n++}`, name, description, responsible, inputs, outputs, icon: 'step' }
}

export const SCENARIOS: CalibrationScenario[] = [
  {
    name: 'HR employee onboarding',
    answers: {
      goal: text('Get new hires fully set up on day one. Right now laptops and accounts are often not ready for a week.'),
      process: text(
        "When a candidate accepts the offer, HR sends the contract for signature. Once it's signed, HR emails IT to create accounts and order a laptop. The office manager orders a desk and badge. On day one the manager walks them through policies and assigns training courses. HR then checks that the paperwork is complete and files it.",
      ),
      friction: text(
        'Chasing IT for accounts and laptops by email. Nobody knows the status, and we re-type the same employee details into payroll, the HR system and the IT ticket.',
      ),
      judgment: text('Deciding salary and start date, approving equipment above standard, and handling right-to-work checks.'),
      risk: choice('High consequence', 'Paying someone wrong or missing a right-to-work check has legal consequences.'),
      information: text(
        'Signed contract, employee details in BambooHR, payroll in Gusto, IT tickets in Jira, and the onboarding checklist in a shared spreadsheet.',
      ),
      impact: outcomes('Save time', 'Reduce errors', 'Improve quality'),
    },
    steps: [
      step('Send contract for signature', 'HR sends the employment contract to the new hire for e-signature.', 'HR', 'Offer details\nCandidate email', 'Signed contract'),
      step('Request accounts and laptop from IT', 'HR emails IT to create accounts and order a laptop.', 'HR', 'Employee details\nStart date', 'IT ticket'),
      step('Order desk and badge', 'The office manager orders a desk and building badge.', 'Office manager', 'Start date', 'Desk and badge ready'),
      step('Walk through policies', 'On day one the manager walks the new hire through company policies.', 'Manager', 'Policy handbook', 'Policies explained'),
      step('Assign training courses', 'The manager assigns the required training courses.', 'Manager', 'Role\nTraining catalog', 'Training assigned'),
      step('Verify right-to-work documents', 'HR checks the right-to-work documents are valid.', 'HR', 'Right-to-work documents', 'Verified documents'),
      step('File onboarding paperwork', 'HR checks the paperwork is complete and files it.', 'HR', 'Signed contract\nVerified documents', 'Complete employee file'),
    ],
    expected: ['automate', 'automate', 'automate', 'keep-human', 'automate', 'keep-human', 'automate'],
  },
  {
    name: 'E-commerce returns',
    answers: {
      goal: text("Process returns within 48 hours instead of a week, without refunding things that shouldn't be refunded."),
      process: text(
        'Customer fills in the returns form on our website. We check the order is within 30 days and email a return label. When the parcel arrives, the warehouse inspects the item. Customer service decides whether to refund, exchange or reject. Then we issue the refund in Shopify and update the stock count.',
      ),
      friction: text(
        'Checking whether orders are within the return window by hand, and the warehouse and customer service passing notes back and forth about the condition of the item.',
      ),
      judgment: text('Deciding whether a damaged or used item qualifies for a refund, and exceptions for loyal customers.'),
      risk: choice('Moderate consequence', "Refunding the wrong amount loses money; rejecting a valid return annoys customers."),
      information: text('Orders and refunds in Shopify, stock levels in a spreadsheet, return reasons from the website form, and photos from the warehouse.'),
      impact: outcomes('Save time', 'Improve customer experience', 'Handle more volume'),
    },
    steps: [
      step('Receive return request', 'Customer fills in the returns form on our website.', 'Customer', 'Order number\nReturn reason', 'Return request'),
      step('Check return window', 'Check the order was placed within the last 30 days.', 'Support Team', 'Return request\nOrder date', 'Eligibility result'),
      step('Email return label', 'Email the customer a prepaid return label.', 'Support Team', 'Eligibility result', 'Return label sent'),
      step('Inspect returned item', 'The warehouse inspects the item and notes its condition.', 'Warehouse team', 'Returned item', 'Condition notes\nPhotos'),
      step('Decide refund, exchange or reject', 'Customer service decides the outcome based on the condition and policy.', 'Support Team', 'Condition notes\nReturn policy', 'Return decision'),
      step('Issue refund in Shopify', 'Issue the approved refund in Shopify.', 'Support Team', 'Return decision', 'Refund issued'),
      step('Update stock count', 'Update the stock spreadsheet for the returned item.', 'Warehouse team', 'Return decision', 'Stock updated'),
    ],
    expected: ['automate', 'automate', 'automate', 'keep-human', 'keep-human', 'automate', 'automate'],
  },
  {
    name: 'Dental clinic appointments',
    answers: {
      goal: text('Fill cancelled appointment slots and cut no-shows. We lose several appointments a week.'),
      process: text(
        "Patients call or book online. The receptionist checks the calendar and books a slot. Two days before, we send a reminder text. If a patient cancels, the receptionist calls people on the waitlist to fill the slot. The dentist reviews the patient's history before the visit.",
      ),
      friction: text('Calling the waitlist one by one takes ages, and reminder texts are sent manually so some get missed.'),
      judgment: text("Deciding which waitlist patient gets an urgent slot, and the dentist's clinical review."),
      risk: choice('High consequence', 'Wrong patient details or a missed clinical note can affect patient safety, and patient data is confidential.'),
      information: text('Appointments, phone numbers and patient history in Dentrix, and the waitlist on a paper list at the front desk.'),
      impact: outcomes('Save time', 'Improve customer experience', 'Reduce errors'),
    },
    steps: [
      step('Book appointment', 'The receptionist checks the calendar and books a slot for the patient.', 'Receptionist', 'Patient request\nAppointment calendar', 'Booked appointment'),
      step('Send reminder text', 'Send the patient a reminder text two days before the visit.', 'Receptionist', 'Booked appointment\nPatient phone number', 'Reminder sent'),
      step('Contact waitlist for cancelled slot', 'When a patient cancels, contact people on the waitlist to fill the slot.', 'Receptionist', 'Cancelled slot\nWaitlist', 'Slot filled'),
      step("Review patient history", "The dentist reviews the patient's clinical history before the visit.", 'Dentist', 'Patient history', 'Clinical notes'),
    ],
    expected: ['automate', 'automate', 'automate', 'keep-human'],
  },
  {
    name: 'B2B sales quotes',
    answers: {
      goal: text('Send accurate quotes within one day. Quotes take three to four days and sometimes have pricing mistakes.'),
      process: text(
        "A lead fills in the contact form. A sales rep qualifies the lead on a call. The rep builds the quote in Excel using the price list. Discounts over 10% need the sales director's approval. Then the rep emails the quote as a PDF and logs it in HubSpot.",
      ),
      friction: text('Building quotes in Excel by copying prices from the price list, and waiting for the director to approve discounts.'),
      judgment: text('Qualifying whether the lead is a good fit, and approving discounts.'),
      risk: choice('Moderate consequence'),
      information: text('Lead details from the website form, the price list in Excel, and customer records in HubSpot.'),
      impact: outcomes('Save time', 'Reduce errors', 'Handle more volume'),
    },
    steps: [
      step('Capture lead from contact form', 'A lead fills in the contact form on the website.', 'Website', 'Contact form submission', 'New lead'),
      step('Qualify the lead', 'A sales rep qualifies the lead on a call.', 'Sales rep', 'New lead', 'Qualified lead'),
      step('Build the quote', 'The rep builds the quote in Excel using the price list.', 'Sales rep', 'Qualified lead\nPrice list', 'Draft quote'),
      step('Approve discount', 'Discounts over 10% need the sales director to approve them.', 'Sales director', 'Draft quote', 'Approved quote'),
      step('Email quote and log in HubSpot', 'The rep emails the quote as a PDF and logs it in HubSpot.', 'Sales rep', 'Approved quote', 'Quote sent\nHubSpot record'),
    ],
    expected: ['automate', 'keep-human', 'automate', 'keep-human', 'automate'],
  },
  {
    name: 'Property maintenance requests',
    answers: {
      goal: text('Fix tenant maintenance issues faster and keep tenants informed.'),
      process: text(
        'Tenants report issues by phone, email or text. The property manager logs the request in a spreadsheet and decides how urgent it is. They pick a contractor and send them the job details. The contractor fixes the issue and sends an invoice. The property manager checks the work was done and pays the invoice.',
      ),
      friction: text('Requests come in through three channels and get lost. Tenants keep calling for updates because nobody tells them the status.'),
      judgment: text('Deciding how urgent a request is, choosing the contractor, and approving invoices above $500.'),
      risk: choice('Moderate consequence', 'A missed urgent repair like a leak can cause damage and liability.'),
      information: text('Tenant contact details, the maintenance spreadsheet, a list of approved contractors, and invoices by email.'),
      impact: outcomes('Save time', 'Improve customer experience'),
    },
    steps: [
      step('Log maintenance request', 'Log the tenant request in the maintenance spreadsheet.', 'Property manager', 'Tenant request', 'Logged request'),
      step('Assess urgency', 'Decide how urgent the request is.', 'Property manager', 'Logged request', 'Urgency level'),
      step('Choose contractor', 'Pick a contractor from the approved list.', 'Property manager', 'Urgency level\nApproved contractors', 'Assigned contractor'),
      step('Send job details to contractor', 'Send the contractor the job details.', 'Property manager', 'Assigned contractor\nLogged request', 'Job sent'),
      step('Update tenant on status', 'Tell the tenant when the job is booked and done.', 'Property manager', 'Job status', 'Tenant informed'),
      step('Approve and pay invoice', 'Check the work was done and pay the contractor invoice.', 'Property manager', 'Contractor invoice', 'Invoice paid'),
    ],
    expected: ['automate', 'keep-human', 'keep-human', 'automate', 'automate', 'keep-human'],
  },
]

/**
 * Hold-out scenarios: written before the rules were tuned on SCENARIOS, and never used to tune them.
 * They measure whether rule changes generalize rather than fit the cases above.
 */
export const HOLDOUT_SCENARIOS: CalibrationScenario[] = [
  {
    name: 'Restaurant supplier ordering',
    answers: {
      goal: text('Stop running out of key ingredients and stop over-ordering produce that goes to waste.'),
      process: text(
        'At closing, the kitchen manager counts stock in the walk-in and writes it on a clipboard. Each morning the owner compares the counts to the par levels in a spreadsheet and works out what to order. The owner places orders with three suppliers by phone or on their websites. When deliveries arrive, the chef checks the items against the invoice and signs for them. The bookkeeper enters the invoices into QuickBooks at the end of the week.',
      ),
      friction: text('Copying the clipboard counts into the spreadsheet every morning, and working out order quantities by hand.'),
      judgment: text('Deciding substitutions when a supplier is out of stock, and rejecting poor-quality deliveries.'),
      risk: choice('Moderate consequence', 'Running out means dishes come off the menu; over-ordering wastes money.'),
      information: text('Stock counts on the clipboard, par levels in a spreadsheet, supplier price lists, and invoices in QuickBooks.'),
      impact: outcomes('Save time', 'Reduce cost', 'Reduce errors'),
    },
    steps: [
      step('Record stock counts', 'The kitchen manager records the walk-in stock counts on a clipboard.', 'Kitchen manager', 'Stock on shelves', 'Stock counts'),
      step('Work out order quantities', 'The owner compares counts to par levels and works out what to order.', 'Owner', 'Stock counts\nPar levels', 'Order list'),
      step('Place supplier orders', 'The owner places orders with suppliers by phone or website.', 'Owner', 'Order list\nSupplier price lists', 'Purchase orders'),
      step('Check delivery against invoice', 'The chef checks delivered items against the invoice and accepts or rejects them.', 'Chef', 'Delivery\nSupplier invoice', 'Accepted delivery'),
      step('Enter invoices into QuickBooks', 'The bookkeeper enters supplier invoices into QuickBooks weekly.', 'Bookkeeper', 'Supplier invoices', 'Invoices recorded'),
    ],
    expected: ['automate', 'automate', 'automate', 'keep-human', 'automate'],
  },
  {
    name: 'IT access requests',
    answers: {
      goal: text('Give employees the software access they need within a day, without giving anyone access they should not have.'),
      process: text(
        "Employees request access to software by emailing the IT inbox. The IT technician reads the request and figures out which system it's for. The employee's manager must approve access to finance systems. The technician creates the account and sends the login details. Every quarter, IT reviews who still needs access.",
      ),
      friction: text('Requests sit in the inbox for days, and technicians have to chase managers for approval by email.'),
      judgment: text('Approving access to finance and HR systems, and deciding who still needs access during the quarterly review.'),
      risk: choice('High consequence', 'Wrong access to finance or HR data is a security and compliance problem.'),
      information: text('Requests in the IT inbox, accounts in Google Workspace and Okta, and approvals by email.'),
      impact: outcomes('Save time', 'Reduce errors'),
    },
    steps: [
      step('Receive access request', 'Employees email the IT inbox to request access to software.', 'Employee', 'Access request email', 'Request ticket'),
      step('Identify the system requested', "The technician reads the request and figures out which system it's for.", 'IT technician', 'Request ticket', 'Categorized request'),
      step('Manager approves finance access', "The employee's manager approves access to finance systems.", 'Manager', 'Categorized request', 'Approval'),
      step('Create account and send login', 'The technician creates the account in Okta and sends the login details.', 'IT technician', 'Approval', 'Account created\nLogin sent'),
      step('Quarterly access review', 'IT reviews who still needs access each quarter and removes the rest.', 'IT team', 'User access list', 'Access removals'),
    ],
    expected: ['automate', 'ai-assist', 'keep-human', 'automate', 'keep-human'],
  },
]

/**
 * Real client cases, anonymized: no names or identifying details. Answers are the client's own words; steps are
 * the map as the consultant recorded it after reviewing the draft (merging or renaming drafted steps), and
 * `expected` is the consultant's recommendation for each step.
 */
export const CLIENT_SCENARIOS: CalibrationScenario[] = [
  {
    name: 'Residential HVAC service: request to invoice (client 1)',
    answers: {
      goal: text(
        "We want to get service requests scheduled faster and stop spending so much time chasing paperwork after the job is done. Right now, we're busy enough that invoices sometimes don't go out until several days after the work is completed. I'd like to get everything organized so we can handle more jobs without hiring another office person.",
      ),
      process: text(
        "Customers usually call us or email when they need a repair. I write down their information or leave the email in our inbox, then figure out which technician can take the job. The technician visits the customer and writes down what was done and any parts used. Sometimes they text me the details, and sometimes I get a paper work order at the end of the day. I use that information to prepare an invoice in our accounting software and email it to the customer. If payment doesn't come in, I have to remember to follow up.",
      ),
      friction: text(
        "Scheduling and all the paperwork after the job. I sometimes have to call a technician to find out what they actually did because the notes are incomplete. I also spend time looking through emails and old records to find a customer's address or figure out whether they've paid. We probably lose a few hours a week just trying to keep everything straight.",
      ),
      judgment: text(
        "I need to decide which jobs are emergencies, which technician is best for the work, and whether a repair needs an estimate or can be handled as a straightforward service call. Sometimes a technician recommends additional work, and I need to check the details before we charge the customer. I don't want a system automatically promising a customer a price or appointment that we can't honor.",
      ),
      risk: choice(
        'High consequence',
        "If we miss a service request or schedule the wrong technician, the customer gets frustrated and we might lose the job. If the technician's notes are wrong or missing, we can invoice the wrong amount or have to call the customer again. Late invoices mean we're waiting longer to get paid. We're a small business, so a few mistakes can take up a lot of our time.",
      ),
      information: text(
        "We need the customer's name, phone number, service address, what is wrong with the equipment, how urgent it is, and when they're available. After the visit, we need the technician's notes, hours worked, parts used, and any extra work approved by the customer. For invoicing, we need our labor rates, parts pricing, and payment status. Most of this is in emails, texts, paper work orders, or our accounting software.",
      ),
      impact: outcomes('Save time', 'Reduce cost', 'Improve customer experience', 'Handle more volume', 'Reduce errors'),
    },
    steps: [
      // Drafted as two steps ("Customers usually call us…" and "Write down their information…"); merged by the consultant
      step(
        'Receive service request',
        'Customers call or email with a repair request. The owner writes down their information and looks up the customer history.',
        'Manager',
        'Customer call or email\nCustomer name and contact details\nService address\nIssue description',
        'Job details recorded',
      ),
      step(
        'Decide urgency and assign technician',
        'Decide whether the job is urgent and find an available technician with the right skills.',
        'Manager',
        'Job details\nTechnician availability\nTechnician skills',
        'Technician assigned\nAppointment arranged',
      ),
      // Drafted as "Visit the customer…" and "Sometimes they text me the details…"; merged by the consultant
      step(
        'Complete work order on site',
        'The technician does the repair and records the work done, hours, parts used and any extra work the customer approved.',
        'Technician',
        'Job details',
        'Work performed\nLabor hours\nParts used\nCustomer-approved additional work',
      ),
      step(
        'Prepare invoice',
        'Prepare the invoice in the accounting software from the work order, labor rates and parts pricing. The owner checks it before it goes out.',
        'Manager',
        'Work performed\nLabor hours\nParts used\nLabor rates\nParts pricing',
        'Invoice ready to send',
      ),
      step(
        'Send invoice and follow up on payment',
        "Email the invoice to the customer and follow up if payment doesn't come in.",
        'Manager',
        'Invoice ready to send\nCustomer email\nPayment status',
        'Invoice sent\nPayment received or follow-up sent',
      ),
    ],
    // Consultant notes: step 1 = AI-assisted intake (chatbot or answering service) that hands off to a person and
    // never promises a price or appointment; step 3 = a structured digital work order replaces texts and paper.
    expected: ['ai-assist', 'keep-human', 'automate', 'automate', 'automate'],
  },
]
