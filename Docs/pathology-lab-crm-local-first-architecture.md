# Local-first pathology lab CRM and report system

## Positioning

This is a diagnostic lab operating system for one pathology or diagnostic lab owner. Version 1 has one authenticated role: `Admin`. The admin manages patients, referrals, partner clinics, tests, orders, results, reports, billing, revenue, and settings.

The product is local-first for development:

- PostgreSQL is the source of truth.
- PDFs and uploads are stored locally through a Docker-hosted object storage service.
- Firebase is not part of v1 runtime storage.
- The storage layer is adapter-based so Firebase Storage can replace the local adapter later.
- The UI uses a top navigation, horizontal tabs, and a large content canvas. It is not sidebar-first.

## Recommended stack

- Next.js App Router
- TypeScript
- PostgreSQL
- Prisma
- Docker Desktop
- MinIO for local object/file storage
- React Server Components for read-heavy pages
- Server Actions for form mutations
- Route handlers for binary PDF/download/share endpoints
- Server-side PDF generation with `@react-pdf/renderer` or Playwright-rendered HTML to PDF
- Zod for validation
- Tailwind CSS or CSS modules for a clean clinical UI

## Local Docker architecture

Use Docker Desktop for:

- `postgres`: relational source of truth
- `minio`: local object storage for reports and uploads
- `minio-setup`: one-time bucket creation

MinIO keeps development production-like because the app writes and reads storage keys instead of raw filesystem paths. Later, the local MinIO adapter can be swapped for Firebase Storage without changing report, upload, or share workflows.

```yaml
# docker-compose.yml
services:
  postgres:
    image: postgres:16
    container_name: lab-crm-postgres
    restart: unless-stopped
    ports:
      - "5432:5432"
    environment:
      POSTGRES_USER: labcrm
      POSTGRES_PASSWORD: labcrm_local_password
      POSTGRES_DB: labcrm
    volumes:
      - ./.data/postgres:/var/lib/postgresql/data

  minio:
    image: minio/minio:latest
    container_name: lab-crm-minio
    restart: unless-stopped
    command: server /data --console-address ":9001"
    ports:
      - "9000:9000"
      - "9001:9001"
    environment:
      MINIO_ROOT_USER: labcrm_minio
      MINIO_ROOT_PASSWORD: labcrm_minio_password
    volumes:
      - ./.data/minio:/data

  minio-setup:
    image: minio/mc:latest
    depends_on:
      - minio
    entrypoint: >
      /bin/sh -c "
      sleep 5;
      mc alias set local http://minio:9000 labcrm_minio labcrm_minio_password;
      mc mb -p local/lab-files;
      mc anonymous set none local/lab-files;
      exit 0;
      "
```

```env
# .env.local
DATABASE_URL="postgresql://labcrm:labcrm_local_password@localhost:5432/labcrm?schema=public"
STORAGE_PROVIDER="local-object"
LOCAL_OBJECT_ENDPOINT="http://localhost:9000"
LOCAL_OBJECT_BUCKET="lab-files"
LOCAL_OBJECT_REGION="us-east-1"
LOCAL_OBJECT_ACCESS_KEY="labcrm_minio"
LOCAL_OBJECT_SECRET_KEY="labcrm_minio_password"
APP_BASE_URL="http://localhost:3000"
REPORT_SHARE_TOKEN_SECRET="replace_with_local_random_secret"
```

## Project structure

```txt
lab-crm/
  app/
    (auth)/
      login/page.tsx
    (app)/
      layout.tsx
      page.tsx
      dashboard/page.tsx
      patients/page.tsx
      patients/[patientId]/page.tsx
      doctors/page.tsx
      doctors/[doctorId]/page.tsx
      clinics/page.tsx
      clinics/[clinicId]/page.tsx
      tests/page.tsx
      tests/[testId]/page.tsx
      orders/page.tsx
      orders/new/page.tsx
      orders/[orderId]/page.tsx
      results/page.tsx
      results/[orderId]/page.tsx
      reports/page.tsx
      reports/[reportId]/page.tsx
      revenue/page.tsx
      settings/page.tsx
    api/
      files/[fileAssetId]/route.ts
      reports/[reportId]/download/route.ts
      reports/[reportId]/preview/route.ts
      share/reports/[token]/route.ts
  components/
    shell/
      AppTopHeader.tsx
      MainTabs.tsx
      ContentCanvas.tsx
      RightDrawer.tsx
      GlobalSearch.tsx
      QuickAddMenu.tsx
    dashboard/
      KpiStrip.tsx
      WorkQueuePanel.tsx
      TopDoctorsTable.tsx
      TopClinicsTable.tsx
      RecentActivityFeed.tsx
    patients/
      PatientForm.tsx
      PatientTable.tsx
      PatientFilters.tsx
      PatientSummary.tsx
      PatientOrderHistory.tsx
    doctors/
      DoctorForm.tsx
      DoctorTable.tsx
      DoctorContributionPanel.tsx
    clinics/
      ClinicForm.tsx
      ClinicTable.tsx
      ClinicContributionPanel.tsx
    tests/
      TestForm.tsx
      TestCatalogTable.tsx
    orders/
      OrderWizard.tsx
      OrderTable.tsx
      OrderStatusTracker.tsx
      TestSelectionGrid.tsx
      BillingSummary.tsx
    results/
      ResultWorklist.tsx
      ResultEntryForm.tsx
      AbnormalFlagBadge.tsx
    reports/
      ReportTable.tsx
      ReportPreview.tsx
      ReportActions.tsx
      ShareLinkButton.tsx
    revenue/
      RevenueKpis.tsx
      PaymentModeBreakdown.tsx
      RevenueByDoctor.tsx
      RevenueByClinic.tsx
      RevenueByTest.tsx
    ui/
      Badge.tsx
      Button.tsx
      DataTable.tsx
      DateRangePicker.tsx
      Drawer.tsx
      FormField.tsx
      Money.tsx
      StatusBadge.tsx
      Tabs.tsx
  lib/
    auth/
      session.ts
      password.ts
      require-admin.ts
    db/
      prisma.ts
    storage/
      types.ts
      index.ts
      local-object-storage.ts
      firebase-storage.ts
      keys.ts
    pdf/
      report-data.ts
      report-template.tsx
      generate-report-pdf.ts
    audit/
      log-activity.ts
    billing/
      invoice-calculator.ts
    reports/
      create-report.ts
      share-links.ts
    validators/
      patient.ts
      doctor.ts
      clinic.ts
      test.ts
      order.ts
      result.ts
      payment.ts
  server/
    actions/
      patients.ts
      doctors.ts
      clinics.ts
      tests.ts
      orders.ts
      results.ts
      reports.ts
      payments.ts
      settings.ts
  prisma/
    schema.prisma
    seed.ts
  docker-compose.yml
  .env.local.example
```

## Route structure

| Route | Purpose |
| --- | --- |
| `/` | Redirect to `/dashboard` after login |
| `/login` | Admin login |
| `/dashboard` | KPIs, queues, recent activity |
| `/patients` | Patient list, search, create/edit drawer |
| `/patients/[patientId]` | Patient profile, orders, reports |
| `/doctors` | Referral doctor list and form |
| `/doctors/[doctorId]` | Doctor detail, referrals, revenue |
| `/clinics` | Partner clinic list and form |
| `/clinics/[clinicId]` | Clinic detail, doctors, patients, revenue |
| `/tests` | Test catalog |
| `/orders` | Order list and status tracking |
| `/orders/new` | New order flow |
| `/orders/[orderId]` | Order detail, billing, sample status |
| `/results` | Pending results worklist |
| `/results/[orderId]` | Result entry and review |
| `/reports` | Report list |
| `/reports/[reportId]` | Report detail, PDF preview, actions |
| `/revenue` | Billing, collections, dues, breakdowns |
| `/settings` | Lab profile, report template, storage settings |
| `/api/reports/[reportId]/preview` | Authenticated inline PDF preview |
| `/api/reports/[reportId]/download` | Authenticated PDF download |
| `/api/share/reports/[token]` | Public secure share route with token validation |

## UI shell

The app shell should be:

- Fixed or sticky top header with lab name, global search, quick add, notifications, and admin profile.
- Horizontal primary tabs below the header: Dashboard, Patients, Doctors, Clinics, Tests, Orders, Results, Reports, Revenue, Settings.
- Main content canvas with page title, compact actions, filters, and dense tables.
- Optional right drawer for quick preview, activity, edit forms, and actions.
- No sidebar as the primary navigation.

Visual direction:

- Clinical, calm, readable, and quick to scan.
- White and soft gray surfaces, high-contrast text, restrained teal/blue action color, amber warning badges, red abnormal/overdue badges, green ready/paid badges.
- Dense tables with sticky headers, clear row actions, and status badges.
- Cards only for KPIs, repeated summaries, and framed tools. The main page should feel like a work surface, not a marketing page.

## Page-by-page UI breakdown

### Dashboard

- KPI strip: today's patients, samples collected, tests pending, reports ready, reports delivered, revenue today, pending dues.
- Work queues: samples to collect, results pending, reports to generate, payments due.
- Tables: top doctors, top clinics.
- Recent activity feed from `ActivityLog`.
- Quick actions: New Patient, New Order, Enter Results, Generate Report, Record Payment.

### Patients

- Search by name, phone, MRN.
- Filters for clinic, referral doctor, recent orders, dues.
- Patient table with MRN, age/sex, phone, clinic, referral doctor, last order, due amount.
- Create/edit form in drawer or modal.
- Detail page with profile, order history, report history, payment history, activity.

### Referral Doctors

- Doctor table with name, specialty, phone, linked clinic, referred patient count, revenue contribution.
- Create/edit doctor form.
- Detail page with referred patients, orders, revenue, linked clinic, activity.

### Partner Clinics

- Clinic table with contact, linked doctors, patients, revenue contribution.
- Create/edit clinic form.
- Detail page with doctors, referred patients, orders, revenue, activity.

### Tests

- Test catalog table with code, name, category, sample type, price, TAT target, result format, active status.
- Create/edit form with reference range fields and optional JSON result schema for multi-field tests.
- Bulk active/inactive support later.

### Orders

- New order wizard: patient, referral doctor, clinic, tests, sample info, billing.
- Order list with order number, patient, tests, sample status, order status, invoice status, due amount.
- Order detail with status tracker, selected tests, sample info, invoice summary, payments, activity.

### Results

- Worklist grouped by pending order or pending test.
- Result entry form supports numeric, text, yes/no, and multi-field results.
- Abnormal flag badges from reference ranges or manual override.
- States: draft, ready, finalized, amended.
- Finalization requires all required result fields to be valid.

### Reports

- Report list with report number, order, patient, status, generated date, delivered date, actions.
- Detail page with PDF preview, metadata, activity, share status.
- Actions: Generate Report, Regenerate/Amend, Download PDF, Copy Share Link, Revoke Share Link, Mark Delivered.
- PDF preview loads from authenticated route handler, not a raw storage URL.

### Revenue

- Total billed, total collected, pending dues, discounts.
- Payment mode breakdown.
- Revenue by doctor, clinic, and test.
- Invoice table and payment tracking.
- Date range filter and export later.

### Settings

- Lab profile: name, address, phone, email, logo.
- Report template: header, footer, signature, disclaimers, reference range display.
- Payment modes.
- Test categories.
- Status labels.
- Storage settings: current provider, bucket, health check, migration readiness.

## Component breakdown

| Area | Components |
| --- | --- |
| Shell | `AppTopHeader`, `MainTabs`, `ContentCanvas`, `GlobalSearch`, `QuickAddMenu`, `NotificationsMenu`, `AdminMenu`, `RightDrawer` |
| Data display | `DataTable`, `StatusBadge`, `Money`, `DateRangePicker`, `EmptyState`, `ActivityFeed` |
| Forms | `PatientForm`, `DoctorForm`, `ClinicForm`, `TestForm`, `OrderWizard`, `ResultEntryForm`, `PaymentForm`, `LabProfileForm` |
| Orders | `PatientPicker`, `DoctorPicker`, `ClinicPicker`, `TestSelectionGrid`, `SampleInfoPanel`, `BillingSummary`, `OrderStatusTracker` |
| Reports | `ReportPreview`, `ReportActions`, `ShareLinkButton`, `ReportMetadataPanel`, `ReportTemplatePreview` |
| Revenue | `RevenueKpis`, `PaymentModeBreakdown`, `RevenueByDoctor`, `RevenueByClinic`, `RevenueByTest`, `InvoiceTable` |

## Prisma schema

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

enum UserRole {
  ADMIN
}

enum Gender {
  MALE
  FEMALE
  OTHER
  UNKNOWN
}

enum ResultFormatType {
  NUMERIC
  TEXT
  BOOLEAN
  MULTI_FIELD
}

enum OrderStatus {
  DRAFT
  SAMPLE_COLLECTED
  IN_PROGRESS
  RESULTS_READY
  REPORT_GENERATED
  DELIVERED
  CANCELLED
}

enum SampleStatus {
  NOT_COLLECTED
  COLLECTED
  RECEIVED
  REJECTED
}

enum ResultStatus {
  DRAFT
  READY
  FINALIZED
  AMENDED
}

enum ReportStatus {
  GENERATING
  GENERATED
  DELIVERED
  REVOKED
  FAILED
}

enum InvoiceStatus {
  DRAFT
  ISSUED
  PARTIALLY_PAID
  PAID
  VOID
}

enum PaymentMode {
  CASH
  UPI
  CARD
  BANK_TRANSFER
  CHEQUE
  OTHER
}

enum FileAssetKind {
  REPORT_PDF
  UPLOAD
  PATIENT_DOCUMENT
  LAB_LOGO
  SIGNATURE
}

enum StorageProvider {
  LOCAL_OBJECT
  FIREBASE
}

enum ActivityEntityType {
  USER
  PATIENT
  REFERRAL_DOCTOR
  PARTNER_CLINIC
  TEST
  LAB_ORDER
  LAB_ORDER_ITEM
  TEST_RESULT
  REPORT
  INVOICE
  PAYMENT
  FILE_ASSET
  SETTINGS
}

model User {
  id              String            @id @default(cuid())
  email           String            @unique
  passwordHash    String
  name            String
  role            UserRole          @default(ADMIN)
  isActive        Boolean           @default(true)
  createdAt       DateTime          @default(now())
  updatedAt       DateTime          @updatedAt

  enteredResults  TestResult[]      @relation("ResultEnteredBy")
  verifiedResults TestResult[]      @relation("ResultVerifiedBy")
  generatedReports Report[]         @relation("ReportGeneratedBy")
  paymentsReceived Payment[]        @relation("PaymentReceivedBy")
  activityLogs    ActivityLog[]     @relation("ActivityActor")
  shareLinks      ReportShareLink[] @relation("ShareLinkCreatedBy")
}

model Patient {
  id               String           @id @default(cuid())
  mrn              String           @unique
  firstName        String
  lastName         String
  phone            String?
  email            String?
  gender           Gender           @default(UNKNOWN)
  birthDate        DateTime?
  addressLine      String?
  city             String?
  state            String?
  postalCode       String?
  notes            String?
  referralDoctorId String?
  clinicId         String?
  createdAt        DateTime         @default(now())
  updatedAt        DateTime         @updatedAt
  deletedAt        DateTime?

  referralDoctor   ReferralDoctor?  @relation(fields: [referralDoctorId], references: [id])
  clinic           PartnerClinic?   @relation(fields: [clinicId], references: [id])
  orders           LabOrder[]

  @@index([lastName, firstName])
  @@index([phone])
  @@index([referralDoctorId])
  @@index([clinicId])
}

model ReferralDoctor {
  id              String          @id @default(cuid())
  name            String
  specialty       String?
  phone           String?
  email           String?
  clinicId        String?
  notes           String?
  isActive        Boolean         @default(true)
  createdAt       DateTime        @default(now())
  updatedAt       DateTime        @updatedAt
  deletedAt       DateTime?

  clinic          PartnerClinic?  @relation(fields: [clinicId], references: [id])
  patients        Patient[]
  orders          LabOrder[]

  @@index([name])
  @@index([clinicId])
}

model PartnerClinic {
  id          String           @id @default(cuid())
  name        String
  contactName String?
  phone       String?
  email       String?
  addressLine String?
  city        String?
  state       String?
  notes       String?
  isActive    Boolean          @default(true)
  createdAt   DateTime         @default(now())
  updatedAt   DateTime         @updatedAt
  deletedAt   DateTime?

  doctors     ReferralDoctor[]
  patients    Patient[]
  orders      LabOrder[]

  @@index([name])
}

model Test {
  id                  String           @id @default(cuid())
  code                String           @unique
  name                String
  category            String
  sampleType          String
  price               Decimal          @db.Decimal(10, 2)
  turnaroundHours     Int?
  resultFormat        ResultFormatType
  unit                String?
  referenceRangeLow   Decimal?         @db.Decimal(12, 4)
  referenceRangeHigh  Decimal?         @db.Decimal(12, 4)
  referenceRangeText  String?
  resultSchema        Json?
  isActive            Boolean          @default(true)
  createdAt           DateTime         @default(now())
  updatedAt           DateTime         @updatedAt
  deletedAt           DateTime?

  orderItems          LabOrderItem[]

  @@index([category])
  @@index([sampleType])
}

model LabOrder {
  id               String          @id @default(cuid())
  orderNumber      String          @unique
  patientId        String
  referralDoctorId String?
  clinicId         String?
  status           OrderStatus     @default(DRAFT)
  sampleStatus     SampleStatus    @default(NOT_COLLECTED)
  sampleCollectedAt DateTime?
  clinicalNotes    String?
  internalNotes    String?
  createdAt        DateTime        @default(now())
  updatedAt        DateTime        @updatedAt
  cancelledAt      DateTime?

  patient          Patient         @relation(fields: [patientId], references: [id])
  referralDoctor   ReferralDoctor? @relation(fields: [referralDoctorId], references: [id])
  clinic           PartnerClinic?  @relation(fields: [clinicId], references: [id])
  items            LabOrderItem[]
  report           Report?
  invoice          Invoice?

  @@index([patientId])
  @@index([referralDoctorId])
  @@index([clinicId])
  @@index([status])
  @@index([sampleStatus])
  @@index([createdAt])
}

model LabOrderItem {
  id             String       @id @default(cuid())
  orderId        String
  testId         String
  priceAtOrder   Decimal      @db.Decimal(10, 2)
  sampleLabel    String?
  sortOrder      Int          @default(0)
  createdAt      DateTime     @default(now())
  updatedAt      DateTime     @updatedAt

  order          LabOrder     @relation(fields: [orderId], references: [id], onDelete: Cascade)
  test           Test         @relation(fields: [testId], references: [id])
  result         TestResult?

  @@unique([orderId, testId])
  @@index([testId])
}

model TestResult {
  id                     String       @id @default(cuid())
  orderItemId            String       @unique
  formatType             ResultFormatType
  numericValue           Decimal?     @db.Decimal(12, 4)
  textValue              String?
  booleanValue           Boolean?
  jsonValue              Json?
  unit                   String?
  referenceRangeSnapshot String?
  abnormalFlag           Boolean      @default(false)
  abnormalNote           String?
  status                 ResultStatus @default(DRAFT)
  enteredById            String?
  verifiedById           String?
  enteredAt              DateTime?
  verifiedAt             DateTime?
  createdAt              DateTime     @default(now())
  updatedAt              DateTime     @updatedAt

  orderItem              LabOrderItem @relation(fields: [orderItemId], references: [id], onDelete: Cascade)
  enteredBy              User?        @relation("ResultEnteredBy", fields: [enteredById], references: [id])
  verifiedBy             User?        @relation("ResultVerifiedBy", fields: [verifiedById], references: [id])

  @@index([status])
  @@index([enteredById])
  @@index([verifiedById])
}

model Report {
  id             String           @id @default(cuid())
  reportNumber   String           @unique
  orderId        String           @unique
  fileAssetId    String?          @unique
  status         ReportStatus     @default(GENERATING)
  version        Int              @default(1)
  checksum       String?
  generatedById  String?
  generatedAt    DateTime?
  deliveredAt    DateTime?
  failedReason   String?
  createdAt      DateTime         @default(now())
  updatedAt      DateTime         @updatedAt

  order          LabOrder         @relation(fields: [orderId], references: [id])
  fileAsset      FileAsset?       @relation(fields: [fileAssetId], references: [id])
  generatedBy    User?            @relation("ReportGeneratedBy", fields: [generatedById], references: [id])
  shareLinks     ReportShareLink[]

  @@index([status])
  @@index([generatedAt])
}

model Invoice {
  id              String        @id @default(cuid())
  invoiceNumber   String        @unique
  orderId         String        @unique
  subtotal        Decimal       @db.Decimal(10, 2)
  discountAmount  Decimal       @default(0) @db.Decimal(10, 2)
  totalAmount     Decimal       @db.Decimal(10, 2)
  collectedAmount Decimal       @default(0) @db.Decimal(10, 2)
  dueAmount       Decimal       @default(0) @db.Decimal(10, 2)
  status          InvoiceStatus @default(DRAFT)
  issuedAt        DateTime?
  createdAt       DateTime      @default(now())
  updatedAt       DateTime      @updatedAt

  order           LabOrder      @relation(fields: [orderId], references: [id])
  payments        Payment[]

  @@index([status])
  @@index([createdAt])
}

model Payment {
  id           String      @id @default(cuid())
  invoiceId    String
  amount       Decimal     @db.Decimal(10, 2)
  mode         PaymentMode
  reference    String?
  note         String?
  receivedById String?
  paidAt       DateTime    @default(now())
  createdAt    DateTime    @default(now())

  invoice      Invoice     @relation(fields: [invoiceId], references: [id], onDelete: Cascade)
  receivedBy   User?       @relation("PaymentReceivedBy", fields: [receivedById], references: [id])

  @@index([invoiceId])
  @@index([mode])
  @@index([paidAt])
}

model FileAsset {
  id              String          @id @default(cuid())
  kind            FileAssetKind
  provider        StorageProvider @default(LOCAL_OBJECT)
  bucket          String
  storageKey      String          @unique
  originalName    String
  mimeType        String
  sizeBytes       Int
  checksum        String?
  createdAt       DateTime        @default(now())
  updatedAt       DateTime        @updatedAt

  report          Report?

  @@index([kind])
  @@index([provider])
}

model ReportShareLink {
  id             String    @id @default(cuid())
  reportId       String
  tokenHash      String    @unique
  tokenPreview   String
  expiresAt      DateTime?
  revokedAt      DateTime?
  createdById    String?
  createdAt      DateTime  @default(now())
  lastAccessedAt DateTime?
  accessCount    Int       @default(0)

  report         Report    @relation(fields: [reportId], references: [id], onDelete: Cascade)
  createdBy      User?     @relation("ShareLinkCreatedBy", fields: [createdById], references: [id])

  @@index([reportId])
  @@index([expiresAt])
  @@index([revokedAt])
}

model ActivityLog {
  id         String             @id @default(cuid())
  actorId    String?
  entityType ActivityEntityType
  entityId   String
  action     String
  before     Json?
  after      Json?
  metadata   Json?
  createdAt  DateTime           @default(now())

  actor      User?              @relation("ActivityActor", fields: [actorId], references: [id])

  @@index([actorId])
  @@index([entityType, entityId])
  @@index([createdAt])
}
```

## Database relations

- `Patient` has many `LabOrder`.
- `ReferralDoctor` has many `Patient` and many `LabOrder`.
- `PartnerClinic` has many `Patient`, many `ReferralDoctor`, and many `LabOrder`.
- `LabOrder` has many `LabOrderItem`.
- `LabOrderItem` points to one `Test`.
- `LabOrderItem` has one optional `TestResult`.
- `LabOrder` has one optional final `Report`.
- `Report` has one optional `FileAsset` for the stored PDF.
- `LabOrder` has one optional `Invoice`.
- `Invoice` has many `Payment`.
- `ActivityLog` stores audit/history by entity type and entity id.
- `ReportShareLink` stores hashed secure share tokens for public report access.

## Server action and API plan

Use Server Actions for validated mutations:

| File | Actions |
| --- | --- |
| `server/actions/patients.ts` | `createPatient`, `updatePatient`, `archivePatient` |
| `server/actions/doctors.ts` | `createDoctor`, `updateDoctor`, `archiveDoctor` |
| `server/actions/clinics.ts` | `createClinic`, `updateClinic`, `archiveClinic` |
| `server/actions/tests.ts` | `createTest`, `updateTest`, `archiveTest` |
| `server/actions/orders.ts` | `createOrder`, `updateSampleStatus`, `cancelOrder` |
| `server/actions/results.ts` | `saveDraftResult`, `markResultReady`, `finalizeOrderResults` |
| `server/actions/reports.ts` | `generateReport`, `createShareLink`, `revokeShareLink`, `markReportDelivered` |
| `server/actions/payments.ts` | `createInvoice`, `recordPayment`, `voidInvoice` |
| `server/actions/settings.ts` | `updateLabProfile`, `updateReportTemplate`, `updateStorageSettings` |

Use route handlers for binary and public access:

- `GET /api/reports/[reportId]/preview`: admin-only inline PDF response.
- `GET /api/reports/[reportId]/download`: admin-only attachment response.
- `GET /api/share/reports/[token]`: public secure report access after token validation.
- `GET /api/files/[fileAssetId]`: admin-only file access for uploads/assets.

Transaction rules:

- Order creation: create `LabOrder`, `LabOrderItem`, `Invoice`, and `ActivityLog` in one transaction.
- Result finalization: validate all required results, update result statuses, update order status, and log activity in one transaction.
- Payment update: create `Payment`, recompute invoice collected/due/status, and log activity in one transaction.
- Report generation: use transactional DB state changes, with object storage compensation because PostgreSQL and object storage cannot share a true atomic transaction.

## PDF report workflow

When admin clicks Generate Report:

1. Validate the admin session.
2. Load the order with patient, doctor, clinic, tests, results, invoice, lab profile, and report template settings.
3. Confirm every required `LabOrderItem` has a `TestResult` in `READY` or `FINALIZED` state.
4. Start a DB transaction:
   - Create or update the single `Report` row for the order with `status = GENERATING`.
   - Freeze final result state by marking relevant results `FINALIZED`.
   - Update `LabOrder.status = RESULTS_READY` if needed.
   - Write an `ActivityLog` entry.
5. Generate PDF bytes server-side using `lib/pdf/generate-report-pdf.ts`.
6. Build a deterministic storage key, for example:
   - `reports/{yyyy}/{mm}/{orderNumber}/report-v{version}.pdf`
7. Upload the PDF to local object storage through `StorageService.putObject`.
8. Compute checksum and size.
9. Start a second DB transaction:
   - Create `FileAsset` with provider `LOCAL_OBJECT`, bucket, storage key, MIME type, size, checksum.
   - Link `Report.fileAssetId`.
   - Set `Report.status = GENERATED`, `generatedAt`, `generatedById`, `checksum`.
   - Set `LabOrder.status = REPORT_GENERATED`.
   - Write `ActivityLog`.
10. Create a secure share link only if requested, or automatically create an active default link based on product choice.
11. Return report metadata to the UI.

Download and preview:

- The UI never uses the raw MinIO URL.
- Admin preview and download routes fetch the file through `StorageService.getObject`.
- Preview responds with `Content-Disposition: inline`.
- Download responds with `Content-Disposition: attachment`.

Share link:

- Generate a random token with at least 32 bytes of entropy.
- Store only a hash in `ReportShareLink.tokenHash`.
- URL format: `/api/share/reports/{token}` or `/share/reports/{token}`.
- Validate not expired, not revoked, report status is generated/delivered, and file exists.
- Increment `accessCount` and `lastAccessedAt`.
- Stream the PDF from storage.

## Storage abstraction

```ts
export type PutObjectInput = {
  key: string;
  body: Buffer | Uint8Array | ReadableStream;
  contentType: string;
  originalName: string;
};

export type StoredObject = {
  provider: "LOCAL_OBJECT" | "FIREBASE";
  bucket: string;
  key: string;
  sizeBytes: number;
  checksum: string;
};

export interface StorageService {
  putObject(input: PutObjectInput): Promise<StoredObject>;
  getObject(key: string): Promise<{ body: ReadableStream; contentType: string; sizeBytes?: number }>;
  getSignedReadUrl(key: string, expiresInSeconds: number): Promise<string>;
  deleteObject(key: string): Promise<void>;
  exists(key: string): Promise<boolean>;
}
```

Local v1 implementation:

- `lib/storage/local-object-storage.ts`
- Uses S3-compatible MinIO client.
- Uses `LOCAL_OBJECT_*` env vars.
- Stores PDFs and uploads in `lab-files` bucket.
- Database stores `bucket` and `storageKey`, not local filesystem paths.

Future Firebase implementation:

- `lib/storage/firebase-storage.ts`
- Implements the same `StorageService`.
- Maps `storageKey` to Firebase object path.
- Keeps `FileAsset` records stable.
- Migration script copies every object from MinIO to Firebase and updates `FileAsset.provider` from `LOCAL_OBJECT` to `FIREBASE`.

## Future Firebase migration plan

Do not build Firebase into the v1 report workflow. Prepare for it by keeping storage isolated:

1. Keep all file reads/writes behind `StorageService`.
2. Store only provider, bucket, key, MIME type, size, and checksum in `FileAsset`.
3. Never persist raw local file paths or MinIO public URLs in business tables.
4. Keep public sharing behind app routes so share URLs do not depend on MinIO or Firebase URL formats.
5. Add Firebase adapter later with the same interface.
6. Run a migration job:
   - Read each `FileAsset` with `provider = LOCAL_OBJECT`.
   - Stream from MinIO.
   - Upload to Firebase Storage with the same `storageKey`.
   - Verify checksum.
   - Update `FileAsset.provider = FIREBASE`.
7. Flip `STORAGE_PROVIDER=firebase`.
8. Keep share URLs unchanged because they resolve through the app.

## Implementation plan

### 1. App shell and top navigation

- Create Next.js App Router project.
- Add auth layout and app layout.
- Build `AppTopHeader`, `MainTabs`, and `ContentCanvas`.
- Add route tabs for all modules.
- Seed one admin user.

### 2. Prisma schema

- Add the schema above.
- Run initial migration.
- Add seed data for lab profile, tests, sample doctors, clinics, and patients.
- Create typed Prisma client helper.

### 3. Patient module

- Patient list with search and filters.
- Create/edit patient drawer.
- Patient detail page with order/report/payment history.
- Activity logging.

### 4. Doctors and clinics modules

- CRUD for referral doctors and partner clinics.
- Link doctors to clinics.
- Detail pages with referred patients and revenue contribution.

### 5. Tests module

- Test catalog CRUD.
- Support numeric, text, boolean, and multi-field result schemas.
- Preserve price and reference range snapshots at order/result time.

### 6. Orders module

- New order flow.
- Patient, doctor, clinic, and test selection.
- Create order items and invoice in one transaction.
- Status tracker and sample status controls.

### 7. Results module

- Pending results worklist.
- Result entry by order and test.
- Draft, ready, finalized states.
- Abnormal flag calculation for numeric values.
- Manual abnormal notes.

### 8. PDF report generation

- Build report data loader.
- Build PDF template from lab profile and results.
- Generate server-side PDF bytes.
- Add report generation action.

### 9. Local report storage and sharing

- Add MinIO Docker service.
- Implement `StorageService`.
- Store generated PDF in MinIO.
- Create `FileAsset` and link to `Report`.
- Add preview/download/share route handlers.
- Add copy share link and revoke link actions.

### 10. Revenue module

- Invoice and payment tracking.
- Recompute collected and due amounts after each payment.
- Revenue KPIs and breakdown queries.
- Date range filters.

### 11. Dashboard analytics

- Dashboard KPI queries.
- Recent activity.
- Pending work queues.
- Top doctors and clinics.

### 12. Settings and polish

- Lab profile.
- Report template settings.
- Payment modes and categories.
- Storage settings health check.
- Empty states, loading states, validation messages, and responsive tuning.

## Important implementation details

- Use Prisma transactions for multi-table writes.
- Use `Decimal` for all money values.
- Store test price snapshots on `LabOrderItem`.
- Store reference range snapshots on `TestResult`.
- Do not allow report generation if required results are missing.
- Do not expose MinIO URLs directly to users.
- Use hashed share tokens, not raw tokens in the database.
- Keep one final report per order for v1 with versioning for regeneration/amendment.
- Audit every create, update, finalization, report generation, share, revoke, payment, and cancellation.
- Use soft deletes for clinical/business records where history matters.
- Validate all Server Actions with Zod.
- Keep query-heavy pages as Server Components and pass only interactive parts to Client Components.

## Edge cases and pitfalls

- Partial result entry: keep order status `IN_PROGRESS` until all required results are ready.
- Report generation failure after file upload: delete the uploaded object or mark report failed and retry with the same version key.
- File upload success but DB update failure: run compensation cleanup for the object key.
- DB success but file missing: show report as failed/unavailable and add a storage health check.
- Duplicate order submission: use idempotency key or disable submit while pending.
- Duplicate test in one order: schema currently prevents duplicate `orderId + testId`; remove that constraint only if repeat testing in one order is required.
- Price changes after order creation: use `priceAtOrder`, not current test price.
- Reference range changes after result entry: use `referenceRangeSnapshot`, not current test range.
- Payment over-collection: block payments greater than due amount unless an explicit adjustment workflow exists.
- Cancelled orders: block result finalization, report generation, and new payments unless explicitly reactivated.
- Share token leakage: allow revoke and expiry; never store raw token.
- Public report access: do not require login, but validate token, expiry, revoked state, report status, and file existence.
- Browser PDF caching: use private cache headers for authenticated previews and controlled cache headers for share links.
- Audit log size: store compact before/after diffs for large objects.
- Local backups: Docker volumes must be included in backup instructions for PostgreSQL and MinIO.
- Firebase migration: share routes should stay app-owned so existing links do not expose or depend on provider URLs.

## First build checklist

1. Create Next.js app and install Prisma, PostgreSQL client, Zod, MinIO/S3 client, PDF library, and UI dependencies.
2. Add Docker Compose and `.env.local.example`.
3. Start Docker Desktop services.
4. Run Prisma migration and seed admin user.
5. Build top navigation shell.
6. Implement patients, doctors, clinics, tests.
7. Implement order creation transaction.
8. Implement result entry/finalization transaction.
9. Implement PDF generation and MinIO upload.
10. Implement report preview, download, and secure share routes.
11. Implement revenue and dashboard queries.
12. Polish settings, audit views, error states, and local backup notes.
