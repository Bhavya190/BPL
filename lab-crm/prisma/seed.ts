import { PrismaClient, UserRole, Gender, ResultFormatType } from '@prisma/client';
import { hashPassword } from '../lib/auth/password';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding database...');

  // 1. Create default admin
  const adminEmail = 'admin@labcrm.local';
  const existingAdmin = await prisma.user.findUnique({
    where: { email: adminEmail }
  });

  let adminUser;
  if (!existingAdmin) {
    const passwordHash = hashPassword('Admin@123');
    adminUser = await prisma.user.create({
      data: {
        email: adminEmail,
        name: 'Lead Pathologist Admin',
        passwordHash,
        role: UserRole.ADMIN,
        isActive: true
      }
    });
    console.log('Created admin user: admin@labcrm.local / Admin@123');
  } else {
    adminUser = existingAdmin;
    console.log('Admin user already exists');
  }

  // 2. Create partner clinics
  const clinicsData = [
    { name: 'City Health Center', contactName: 'Dr. A. K. Sharma', phone: '9876543210', email: 'sharma@cityhealth.com', city: 'New Delhi', state: 'Delhi' },
    { name: 'Apex Diagnostic Point', contactName: 'Dr. S. Roy', phone: '9876543211', email: 'roy@apex.com', city: 'Noida', state: 'UP' }
  ];

  const clinics = [];
  for (const c of clinicsData) {
    const existing = await prisma.partnerClinic.findFirst({ where: { name: c.name } });
    if (!existing) {
      const clinic = await prisma.partnerClinic.create({ data: c });
      clinics.push(clinic);
    } else {
      clinics.push(existing);
    }
  }
  console.log(`Seeded ${clinics.length} partner clinics.`);

  // 3. Create referral doctors
  const doctorsData = [
    { name: 'Dr. Rajesh Varma', specialty: 'General Medicine', phone: '9876543212', email: 'varma@gmail.com', clinicId: clinics[0].id },
    { name: 'Dr. Sunita Patel', specialty: 'Pediatrics', phone: '9876543213', email: 'patel@gmail.com', clinicId: clinics[0].id },
    { name: 'Dr. Amit Sen', specialty: 'Cardiology', phone: '9876543214', email: 'sen@gmail.com', clinicId: clinics[1].id }
  ];

  const doctors = [];
  for (const d of doctorsData) {
    const existing = await prisma.referralDoctor.findFirst({ where: { name: d.name } });
    if (!existing) {
      const doc = await prisma.referralDoctor.create({ data: d });
      doctors.push(doc);
    } else {
      doctors.push(existing);
    }
  }
  console.log(`Seeded ${doctors.length} referral doctors.`);

  // 4. Create patients
  const patientsData = [
    { mrn: 'MRN-2026-0001', firstName: 'Rahul', lastName: 'Kumar', phone: '9876543220', email: 'rahul@gmail.com', gender: Gender.MALE, birthDate: new Date('1992-05-15'), addressLine: '12 Green Park', city: 'New Delhi', state: 'Delhi', referralDoctorId: doctors[0].id, clinicId: clinics[0].id },
    { mrn: 'MRN-2026-0002', firstName: 'Ananya', lastName: 'Gupta', phone: '9876543221', email: 'ananya@gmail.com', gender: Gender.FEMALE, birthDate: new Date('1998-09-22'), addressLine: '45 Saket', city: 'New Delhi', state: 'Delhi', referralDoctorId: doctors[1].id, clinicId: clinics[0].id },
    { mrn: 'MRN-2026-0003', firstName: 'Karan', lastName: 'Malhotra', phone: '9876543222', email: 'karan@gmail.com', gender: Gender.MALE, birthDate: new Date('1981-12-05'), addressLine: '78 Sector 15', city: 'Noida', state: 'UP', referralDoctorId: doctors[2].id, clinicId: clinics[1].id }
  ];

  const patients = [];
  for (const p of patientsData) {
    const existing = await prisma.patient.findUnique({ where: { mrn: p.mrn } });
    if (!existing) {
      const pat = await prisma.patient.create({ data: p });
      patients.push(pat);
    } else {
      patients.push(existing);
    }
  }
  console.log(`Seeded ${patients.length} patients.`);

  // 5. Create Tests Catalog
  const testsData = [
    {
      code: 'GLU',
      name: 'Fasting Blood Sugar',
      category: 'Biochemistry',
      sampleType: 'Fluoride Plasma',
      price: 120.00,
      turnaroundHours: 12,
      resultFormat: ResultFormatType.NUMERIC,
      unit: 'mg/dL',
      referenceRangeLow: 70.0,
      referenceRangeHigh: 100.0,
      referenceRangeText: '70.00 - 100.00 mg/dL'
    },
    {
      code: 'TSH',
      name: 'Thyroid Stimulating Hormone',
      category: 'Immunology',
      sampleType: 'Serum',
      price: 450.00,
      turnaroundHours: 24,
      resultFormat: ResultFormatType.NUMERIC,
      unit: 'µIU/mL',
      referenceRangeLow: 0.4,
      referenceRangeHigh: 4.5,
      referenceRangeText: '0.40 - 4.50 µIU/mL'
    },
    {
      code: 'HIV',
      name: 'HIV Rapid Test',
      category: 'Serology',
      sampleType: 'Serum',
      price: 500.00,
      turnaroundHours: 12,
      resultFormat: ResultFormatType.BOOLEAN,
      referenceRangeText: 'Non-Reactive'
    },
    {
      code: 'MAL',
      name: 'Malaria Smear',
      category: 'Hematology',
      sampleType: 'Whole Blood',
      price: 200.00,
      turnaroundHours: 12,
      resultFormat: ResultFormatType.TEXT,
      referenceRangeText: 'Negative'
    },
    {
      code: 'CBC',
      name: 'Complete Blood Count',
      category: 'Hematology',
      sampleType: 'Whole Blood (EDTA)',
      price: 350.00,
      turnaroundHours: 24,
      resultFormat: ResultFormatType.MULTI_FIELD,
      referenceRangeText: 'Refer to multi-field range schema',
      resultSchema: {
        fields: [
          { name: 'hemoglobin', displayName: 'Hemoglobin', type: 'numeric', unit: 'g/dL', refLow: 13.0, refHigh: 17.0 },
          { name: 'wbc', displayName: 'Total Leukocyte Count (WBC)', type: 'numeric', unit: '/cu mm', refLow: 4000, refHigh: 11000 },
          { name: 'platelets', displayName: 'Platelet Count', type: 'numeric', unit: '/cu mm', refLow: 150000, refHigh: 450000 }
        ]
      }
    },
    {
      code: 'LIP',
      name: 'Lipid Profile',
      category: 'Biochemistry',
      sampleType: 'Serum',
      price: 650.00,
      turnaroundHours: 24,
      resultFormat: ResultFormatType.MULTI_FIELD,
      referenceRangeText: 'Refer to lipid profiles',
      resultSchema: {
        fields: [
          { name: 'cholesterol', displayName: 'Total Cholesterol', type: 'numeric', unit: 'mg/dL', refLow: 100, refHigh: 200 },
          { name: 'triglycerides', displayName: 'Triglycerides', type: 'numeric', unit: 'mg/dL', refLow: 50, refHigh: 150 },
          { name: 'hdl', displayName: 'HDL Cholesterol', type: 'numeric', unit: 'mg/dL', refLow: 40, refHigh: 60 },
          { name: 'ldl', displayName: 'LDL Cholesterol', type: 'numeric', unit: 'mg/dL', refLow: 50, refHigh: 130 }
        ]
      }
    }
  ];

  let seededTestsCount = 0;
  for (const t of testsData) {
    const existing = await prisma.test.findUnique({ where: { code: t.code } });
    if (!existing) {
      await prisma.test.create({ data: t });
      seededTestsCount++;
    }
  }
  console.log(`Seeded ${seededTestsCount} new tests.`);

  console.log('Seeding finished successfully.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
