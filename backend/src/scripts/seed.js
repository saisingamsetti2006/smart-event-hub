import mongoose from 'mongoose';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import QRCode from 'qrcode';
import { User } from '../models/User.js';
import { Event } from '../models/Event.js';
import { Registration } from '../models/Registration.js';
import { Attendance } from '../models/Attendance.js';
import { Feedback } from '../models/Feedback.js';
import { Notification } from '../models/Notification.js';

dotenv.config();

const seedDatabase = async () => {
  try {
    const mongoUri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/smart_event_hub';
    await mongoose.connect(mongoUri);
    console.log('[Seed] Connected to MongoDB.');

    // Ensure upload directories exist
    const qrcodesDir = path.resolve('public/uploads/qrcodes');
    if (!fs.existsSync(qrcodesDir)) {
      fs.mkdirSync(qrcodesDir, { recursive: true });
    }

    // Generate sample UPI QR code image if not present
    const qrFilePath = path.join(qrcodesDir, 'srkr_upi_qr.png');
    if (!fs.existsSync(qrFilePath)) {
      await QRCode.toFile(qrFilePath, 'upi://pay?pa=srkrengg@sbi&pn=SRKR%20Engineering%20College&cu=INR', {
        width: 400,
        margin: 2,
        color: { dark: '#0c2340', light: '#ffffff' },
      });
      console.log('[Seed] Generated sample UPI QR code image at:', qrFilePath);
    }

    // 1. Idempotently Upsert Demo Users
    console.log('[Seed] Seeding/Updating demo user accounts for SRKR Engineering College...');

    const upsertUser = async (filter, userData) => {
      let user = await User.findOne(filter);
      if (user) {
        Object.assign(user, userData);
        await user.save();
        return user;
      }
      return await User.create(userData);
    };

    const admin = await upsertUser({ email: 'admin@college.edu' }, {
      name: 'Dr. M. Jagapathi Raju',
      email: 'admin@college.edu',
      passwordHash: 'Admin@123',
      role: 'admin',
      accountStatus: 'active',
      college: 'SRKR Engineering College',
      department: 'College Administration',
      phone: '9848011223',
      collegeRegistrationNumber: 'ADMIN-SRKR-001',
      studentIdNumber: 'ADMIN-SRKR-001',
    });

    const organizerTech = await upsertUser({ email: 'acm@college.edu' }, {
      name: 'SRKR CSE Association',
      email: 'acm@college.edu',
      passwordHash: 'Organizer@123',
      role: 'organizer',
      accountStatus: 'active',
      organizerVerificationStatus: 'verified',
      college: 'SRKR Engineering College',
      department: 'Computer Science & Engineering',
      phone: '9848022334',
      collegeRegistrationNumber: 'ORG-SRKR-CSE',
      studentIdNumber: 'ORG-SRKR-CSE',
      bio: 'Official Department of CSE Club at SRKR Engineering College organizing hackathons and workshops.',
    });

    const organizerECE = await upsertUser({ email: 'cultural@college.edu' }, {
      name: 'SRKR ECE Society',
      email: 'cultural@college.edu',
      passwordHash: 'Organizer@123',
      role: 'organizer',
      accountStatus: 'active',
      organizerVerificationStatus: 'verified',
      college: 'SRKR Engineering College',
      department: 'Electronics & Communication Engineering',
      phone: '9848033445',
      collegeRegistrationNumber: 'ORG-SRKR-ECE',
      studentIdNumber: 'ORG-SRKR-ECE',
      bio: 'Department of ECE Student Association for technical symposiums and cultural fests.',
    });

    const student1 = await upsertUser({ email: 'student@college.edu' }, {
      name: 'Sai Varun Singamsetti',
      email: 'student@college.edu',
      passwordHash: 'Student@123',
      role: 'student',
      accountStatus: 'active',
      college: 'SRKR Engineering College',
      department: 'Computer Science & Engineering',
      collegeRegistrationNumber: '22B91A0501',
      studentIdNumber: '22B91A0501',
      phone: '9848044556',
    });

    const student2 = await upsertUser({ email: 'ananya@college.edu' }, {
      name: 'P. Ananya Varma',
      email: 'ananya@college.edu',
      passwordHash: 'Student@123',
      role: 'student',
      accountStatus: 'active',
      college: 'SRKR Engineering College',
      department: 'Information Technology',
      collegeRegistrationNumber: '22B91A1205',
      studentIdNumber: '22B91A1205',
      phone: '9848055667',
    });

    console.log('[Seed] Users verified.');

    // 2. Upsert Real College Events (Historical relative to Oct 21, 2026)
    console.log('[Seed] Seeding confirmed historical events with real posters...');

    const historicalEvents = [
      {
        title: 'Sagi Rama Krishnam Raju Memorial Combined West Godavari District Badminton Selection Championship 2026',
        description: 'District level badminton selection championship hosted at SRKR Indoor Sports Complex in memory of our founder Sagi Rama Krishnam Raju garu.',
        category: 'Sports',
        posterUrl: '/uploads/posters/badminton.png',
        organizerId: organizerECE._id,
        startDateTime: new Date('2026-07-17T09:00:00.000Z'),
        endDateTime: new Date('2026-07-19T18:00:00.000Z'),
        registrationDeadline: new Date('2026-07-16T17:00:00.000Z'),
        venue: 'SRKR Indoor Sports Complex, Chinna Amiram, Bhimavaram',
        capacity: 120,
        registeredCount: 45,
        fee: 0,
        status: 'completed',
        approvedAt: new Date('2026-07-01T10:00:00.000Z'),
        approvedBy: admin._id,
      },
      {
        title: '5-Day Bootcamp on Design and Aeromechanics of Unmanned Aerial Systems for Surveillance with Sensor Fusion',
        description: 'Comprehensive 5-day hands-on bootcamp covering UAV design, flight dynamics, aeromechanics, sensor integration, and aerial surveillance systems.',
        category: 'Workshop',
        posterUrl: '/uploads/posters/dronebootcamp.png',
        organizerId: organizerTech._id,
        startDateTime: new Date('2026-10-05T09:30:00.000Z'),
        endDateTime: new Date('2026-10-09T17:30:00.000Z'),
        registrationDeadline: new Date('2026-10-04T18:00:00.000Z'),
        venue: 'Department of Mechanical Engineering, CAD/CAM Lab & Ground',
        capacity: 80,
        registeredCount: 65,
        fee: 500,
        paymentQrUrl: '/uploads/qrcodes/srkr_upi_qr.png',
        upiId: 'srkrengg@sbi',
        status: 'completed',
        approvedAt: new Date('2026-09-20T10:00:00.000Z'),
        approvedBy: admin._id,
      },
      {
        title: 'HackOverflow 2K25',
        description: '36-hour inter-collegiate hackathon challenging student teams to develop software and hardware solutions for agriculture, healthcare, and education.',
        category: 'Hackathon',
        posterUrl: '/uploads/posters/hack-over-flow2k25.png',
        organizerId: organizerTech._id,
        startDateTime: new Date('2025-12-19T10:00:00.000Z'),
        endDateTime: new Date('2025-12-20T18:00:00.000Z'),
        registrationDeadline: new Date('2025-12-18T20:00:00.000Z'),
        venue: 'CSE Department Computing Labs, SRKR Campus',
        capacity: 200,
        registeredCount: 180,
        fee: 200,
        paymentQrUrl: '/uploads/qrcodes/srkr_upi_qr.png',
        upiId: 'srkrengg@sbi',
        status: 'completed',
        approvedAt: new Date('2025-12-01T10:00:00.000Z'),
        approvedBy: admin._id,
      },
      {
        title: 'Jaitra 2026',
        description: 'National Level Technical and Cultural Festival bringing together thousands of engineering talents across Andhra Pradesh and Telangana.',
        category: 'Cultural',
        posterUrl: '/uploads/posters/jaitra2k26.png',
        organizerId: organizerECE._id,
        startDateTime: new Date('2026-01-07T09:00:00.000Z'),
        endDateTime: new Date('2026-01-09T22:00:00.000Z'),
        registrationDeadline: new Date('2026-01-06T18:00:00.000Z'),
        venue: 'Open Air Auditorium, SRKR Engineering College',
        capacity: 1000,
        registeredCount: 850,
        fee: 150,
        paymentQrUrl: '/uploads/qrcodes/srkr_upi_qr.png',
        upiId: 'srkrengg@sbi',
        status: 'completed',
        approvedAt: new Date('2025-12-20T10:00:00.000Z'),
        approvedBy: admin._id,
      },
      {
        title: "Let's Automate with n8n 2K25",
        description: 'Practical automation workshop diving into workflow automation, API orchestration, and low-code AI workflows with n8n.',
        category: 'Workshop',
        posterUrl: '/uploads/posters/n8nworkshop.png',
        organizerId: organizerTech._id,
        startDateTime: new Date('2025-12-23T09:30:00.000Z'),
        endDateTime: new Date('2025-12-24T17:00:00.000Z'),
        registrationDeadline: new Date('2025-12-22T21:00:00.000Z'),
        venue: 'Seminar Hall 1, CSE Block',
        capacity: 100,
        registeredCount: 95,
        fee: 0,
        status: 'completed',
        approvedAt: new Date('2025-12-10T10:00:00.000Z'),
        approvedBy: admin._id,
      },
      {
        title: 'Prajwalan 2K26',
        description: 'Annual National Technical Symposium featuring paper presentations, coding sprints, design quests, and robotics arena battles.',
        category: 'Technical',
        posterUrl: '/uploads/posters/prajwalan2k26.png',
        organizerId: organizerTech._id,
        startDateTime: new Date('2026-02-27T09:00:00.000Z'),
        endDateTime: new Date('2026-02-28T18:00:00.000Z'),
        registrationDeadline: new Date('2026-02-26T18:00:00.000Z'),
        venue: 'Main Auditorium & E-Classrooms, SRKR Campus',
        capacity: 500,
        registeredCount: 420,
        fee: 100,
        paymentQrUrl: '/uploads/qrcodes/srkr_upi_qr.png',
        upiId: 'srkrengg@sbi',
        status: 'completed',
        approvedAt: new Date('2026-02-10T10:00:00.000Z'),
        approvedBy: admin._id,
      },
      {
        title: 'Samagra 2K25',
        description: 'Inter-branch youth forum and student club initiative. Exact dates are unconfirmed.',
        category: 'Social & Club',
        posterUrl: '/uploads/posters/samagra2k26.png',
        organizerId: organizerECE._id,
        venue: 'To be announced (SRKR Campus)',
        capacity: 250,
        fee: 0,
        status: 'draft', // Kept unpublished / archived until exact dates are confirmed
      },
      {
        title: 'Three-Day Video Editing Workshop',
        description: 'Hands-on media editing masterclass on Premiere Pro, DaVinci Resolve, motion typography, and social media storytelling.',
        category: 'Workshop',
        posterUrl: '/uploads/posters/video editing workshop.png',
        organizerId: organizerECE._id,
        startDateTime: new Date('2026-10-07T09:30:00.000Z'),
        endDateTime: new Date('2026-10-09T17:30:00.000Z'),
        registrationDeadline: new Date('2026-10-06T20:00:00.000Z'),
        venue: 'Digital Media Studio, ECE Block',
        capacity: 60,
        fee: 250,
        paymentQrUrl: '/uploads/qrcodes/srkr_upi_qr.png',
        upiId: 'srkrengg@sbi',
        status: 'completed',
        approvedAt: new Date('2026-09-25T10:00:00.000Z'),
        approvedBy: admin._id,
      },
    ];

    // 3. Upsert Active Upcoming Events for Live Testing
    // (Current date is October 21, 2026)
    // NOTE: Unrelated events must NEVER reuse HackOverflow or other real event posters;
    // they use the neutral SRKR branded placeholder poster.
    console.log('[Seed] Seeding active upcoming Free and Paid events with neutral SRKR placeholder...');

    const upcomingFreeEvent = {
      title: 'SRKR TechFest 2026: Project Innovation Expo',
      description: 'Annual technical exposition showcasing state-of-the-art engineering capstone projects, AI research papers, and startup prototypes by SRKR students.',
      category: 'Technical',
      posterUrl: '/uploads/posters/srkr_default_poster.svg',
      organizerId: organizerTech._id,
      startDateTime: new Date('2026-11-15T09:30:00.000Z'),
      endDateTime: new Date('2026-11-16T17:30:00.000Z'),
      registrationDeadline: new Date('2026-11-14T23:59:00.000Z'),
      venue: 'Main Auditorium, SRKR Engineering College, Bhimavaram',
      capacity: 300,
      fee: 0,
      status: 'approved',
      approvedAt: new Date('2026-10-15T10:00:00.000Z'),
      approvedBy: admin._id,
    };

    const upcomingPaidEvent = {
      title: 'National AI & Cyber Security Summit 2026',
      description: '2-Day flagship conference featuring offensive security labs, ethical hacking workshops, and cloud security architecture sessions led by industry CISOs.',
      category: 'Technical',
      posterUrl: '/uploads/posters/srkr_default_poster.svg',
      organizerId: organizerTech._id,
      startDateTime: new Date('2026-11-25T09:00:00.000Z'),
      endDateTime: new Date('2026-11-26T18:00:00.000Z'),
      registrationDeadline: new Date('2026-11-24T20:00:00.000Z'),
      venue: 'ECE Seminar Complex, SRKR Engineering College',
      capacity: 150,
      fee: 250,
      paymentQrUrl: '/uploads/qrcodes/srkr_upi_qr.png',
      upiId: 'srkrengg@sbi',
      status: 'approved',
      approvedAt: new Date('2026-10-18T10:00:00.000Z'),
      approvedBy: admin._id,
    };

    const allSeedEvents = [...historicalEvents, upcomingFreeEvent, upcomingPaidEvent];

    for (const evt of allSeedEvents) {
      const existing = await Event.findOne({ title: evt.title });
      if (existing) {
        // Calculate real non-cancelled registration count from database
        const actualCount = await Registration.countDocuments({
          eventId: existing._id,
          status: { $in: ['Confirmed', 'confirmed', 'Pending Payment Verification'] },
        });
        Object.assign(existing, evt);
        existing.registeredCount = actualCount;
        await existing.save();
      } else {
        await Event.create(evt);
      }
    }

    // Replace any legacy generic Unsplash images on other existing events with neutral SRKR placeholder
    console.log('[Seed] Neutralizing legacy generic Unsplash stock images with SRKR branded placeholder...');
    await Event.updateMany(
      {
        posterUrl: { $regex: 'images\\.unsplash\\.com', $options: 'i' },
      },
      {
        $set: { posterUrl: '/uploads/posters/srkr_default_poster.svg' },
      }
    );

    // Replace any legacy "Apex" mentions in titles with "SRKR"
    const legacyApexEvents = await Event.find({ title: { $regex: 'Apex', $options: 'i' } });
    for (const le of legacyApexEvents) {
      le.title = le.title.replace(/Apex/gi, 'SRKR');
      await le.save();
    }

    // Synchronize registeredCount across all database events with actual Registration documents
    console.log('[Seed] Synchronizing registration counts for all events...');
    const allDbEvents = await Event.find({});
    for (const ev of allDbEvents) {
      const realCount = await Registration.countDocuments({
        eventId: ev._id,
        status: { $in: ['Confirmed', 'confirmed', 'Pending Payment Verification'] },
      });
      ev.registeredCount = realCount;
      await ev.save();
    }

    console.log('[Seed] Seeding completed successfully.');
    await mongoose.disconnect();
    process.exit(0);
  } catch (err) {
    console.error('[Seed Error]:', err);
    await mongoose.disconnect();
    process.exit(1);
  }
};

seedDatabase();
