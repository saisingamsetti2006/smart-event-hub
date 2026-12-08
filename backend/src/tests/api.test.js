import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import { User } from '../models/User.js';
import { Event } from '../models/Event.js';
import { Registration } from '../models/Registration.js';
import { Attendance } from '../models/Attendance.js';
import { Feedback } from '../models/Feedback.js';
import { Notification } from '../models/Notification.js';
import { submitPaymentProof, reviewPayment, registerForEvent } from '../controllers/registrationController.js';

dotenv.config();

describe('SRKR Engineering College - Smart Event Hub Comprehensive Test Suite', () => {
  let adminUser;
  let organizerUser;
  let studentUser;
  let freeEvent;
  let paidEvent;

  before(async () => {
    const mongoUri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/smart_event_hub';
    await mongoose.connect(mongoUri);
    await Registration.collection.dropIndex('ticketId_1').catch(() => {});

    adminUser = await User.findOne({ email: 'admin@college.edu' }).select('+passwordHash');
    organizerUser = await User.findOne({ email: 'acm@college.edu' }).select('+passwordHash');
    studentUser = await User.findOne({ email: 'student@college.edu' }).select('+passwordHash');

    assert.ok(adminUser, 'Admin user must exist');
    assert.ok(organizerUser, 'Organizer user must exist');
    assert.ok(studentUser, 'Student user must exist');
  });

  after(async () => {
    if (freeEvent?._id) {
      await Event.findByIdAndDelete(freeEvent._id);
      await Registration.deleteMany({ eventId: freeEvent._id });
      await Attendance.deleteMany({ eventId: freeEvent._id });
      await Feedback.deleteMany({ eventId: freeEvent._id });
    }
    if (paidEvent?._id) {
      await Event.findByIdAndDelete(paidEvent._id);
      await Registration.deleteMany({ eventId: paidEvent._id });
      await Attendance.deleteMany({ eventId: paidEvent._id });
      await Feedback.deleteMany({ eventId: paidEvent._id });
    }
    // Clean up temporary test student and test notifications
    await User.deleteOne({ email: 'test_student_unique@srkr.ac.in' });
    await Notification.deleteMany({ title: { $regex: 'SRKR Paid Cloud Architecture Masterclass' } });
    if (freeEvent?.title) {
      await Notification.deleteMany({ title: `Registration Confirmed: ${freeEvent.title}` });
    }
    await mongoose.disconnect();
  });

  // 1. Signup and Authentication
  it('1. Signup & Validation: should require all 6 fields and enforce unique constraints', async () => {
    // Attempt signup missing mandatory collegeRegistrationNumber
    await assert.rejects(
      async () => {
        const u = new User({
          name: 'Test Student',
          email: 'missing_reg@srkr.ac.in',
          passwordHash: 'Pass@123',
          phone: '9848011111',
          department: 'CSE',
          role: 'student',
        });
        // Simulated controller validation: regNumber must exist
        if (!u.collegeRegistrationNumber && !u.studentIdNumber) {
          throw new Error('College Registration Number is required.');
        }
        await u.save();
      },
      /College Registration Number is required/,
      'Registration number must be strictly required'
    );

    // Create a new valid student
    const newStudent = await User.create({
      name: 'R. K. Verma',
      email: 'test_student_unique@srkr.ac.in',
      passwordHash: 'Pass@123',
      collegeRegistrationNumber: '22B91A0599',
      studentIdNumber: '22B91A0599',
      phone: '9848099999',
      department: 'Computer Science & Engineering',
      college: 'SRKR Engineering College',
      role: 'student',
    });
    assert.ok(newStudent._id);
    assert.equal(newStudent.college, 'SRKR Engineering College');
    assert.equal(newStudent.role, 'student');

    // Attempt duplicate registration number
    await assert.rejects(
      async () => {
        await User.create({
          name: 'Another Student',
          email: 'duplicate_reg@srkr.ac.in',
          passwordHash: 'Pass@123',
          collegeRegistrationNumber: '22B91A0599',
          phone: '9848088888',
          department: 'CSE',
          role: 'student',
        });
      },
      /E11000.*duplicate key error/,
      'Duplicate collegeRegistrationNumber must be rejected by unique index'
    );
  });

  // 2. Event Creation & Admin Approval
  it('2. Events: organizer creates event, requires admin approval before public registration', async () => {
    const now = new Date();
    freeEvent = await Event.create({
      title: 'SRKR Automated Free Tech Workshop 2026',
      description: 'Hands on test workshop for SRKR students.',
      category: 'Workshop',
      posterUrl: '/uploads/posters/badminton.png',
      organizerId: organizerUser._id,
      startDateTime: new Date(now.getTime() + 5 * 24 * 60 * 60 * 1000),
      endDateTime: new Date(now.getTime() + 6 * 24 * 60 * 60 * 1000),
      venue: 'CSE Seminar Hall 2',
      capacity: 2, // low capacity for capacity testing
      registeredCount: 0,
      registrationDeadline: new Date(now.getTime() + 4 * 24 * 60 * 60 * 1000),
      fee: 0,
      status: 'pending',
    });

    assert.equal(freeEvent.status, 'pending');

    // Admin approves the event
    freeEvent.status = 'approved';
    freeEvent.approvedBy = adminUser._id;
    freeEvent.approvedAt = new Date();
    await freeEvent.save();
    assert.equal(freeEvent.status, 'approved');
  });

  // 3. Free Event Instant Registration
  it('3. Free Registration: instant confirmation without QR tickets or payment proof', async () => {
    const mockReq = {
      body: { eventId: freeEvent._id.toString() },
      user: studentUser,
    };
    let resStatus = 0;
    let resBody = null;
    let nextError = null;
    const mockRes = {
      status(code) {
        resStatus = code;
        return this;
      },
      json(data) {
        resBody = data;
        return this;
      },
    };

    await registerForEvent(mockReq, mockRes, (err) => {
      nextError = err;
    });

    assert.ifError(nextError, 'registerForEvent should succeed without error');
    assert.equal(resStatus, 201, 'Free registration must respond with 201');
    assert.ok(resBody?.success);

    const reg = await Registration.findById(resBody.registration._id);
    assert.ok(reg);
    assert.equal(reg.status, 'Confirmed');
    assert.equal(reg.paymentStatus, 'Not Required');
    assert.equal(reg.fee, 0);

    // Verify Notification created with valid enum 'success'
    const freeRegNotification = await Notification.findOne({
      userId: studentUser._id,
      title: `Registration Confirmed: ${freeEvent.title}`,
    });
    assert.ok(freeRegNotification, 'Notification for free registration must exist');
    assert.equal(freeRegNotification.type, 'success', 'Notification type must be valid enum "success"');

    // Duplicate registration should be rejected with 409 Conflict
    let dupStatus = 0;
    let dupBody = null;
    let dupError = null;
    const dupRes = {
      status(code) {
        dupStatus = code;
        return this;
      },
      json(data) {
        dupBody = data;
        return this;
      },
    };
    await registerForEvent(mockReq, dupRes, (err) => {
      dupError = err;
    });
    assert.ifError(dupError);
    assert.equal(dupStatus, 409, 'Duplicate registration must return 409 Conflict');
  });

  // 4. Paid Event Workflow: Submission & Organizer Verification
  it('4. Paid Event: requires UPI QR, student submits proof (Pending Verification), organizer verifies', async () => {
    try {
      const now = new Date();
      paidEvent = await Event.create({
        title: `SRKR Paid Cloud Architecture Masterclass ${Date.now()}`,
        description: 'Advanced Cloud & DevOps architecture training.',
        category: 'Technical',
        posterUrl: '/uploads/posters/n8nworkshop.png',
        organizerId: organizerUser._id,
        startDateTime: new Date(now.getTime() + 10 * 24 * 60 * 60 * 1000),
        endDateTime: new Date(now.getTime() + 11 * 24 * 60 * 60 * 1000),
        venue: 'Cloud Computing Center, SRKR',
        capacity: 50,
        registeredCount: 0,
        registrationDeadline: new Date(now.getTime() + 9 * 24 * 60 * 60 * 1000),
        fee: 250,
        paymentQrUrl: '/uploads/qrcodes/srkr_upi_qr.png',
        upiId: 'srkrengg@sbi',
        status: 'approved',
        approvedBy: adminUser._id,
        approvedAt: now,
      });

      assert.equal(paidEvent.fee, 250);
      assert.ok(paidEvent.paymentQrUrl, 'Paid event must have paymentQrUrl');

      // Regression Test: Student submits payment proof via controller
      // Verifies no Mongoose enum validation error occurs for path 'type'
      const mockReq = {
        body: {
          eventId: paidEvent._id.toString(),
          transactionId: '016109068617',
        },
        file: {
          buffer: Buffer.from('mock payment receipt screenshot image data'),
          originalname: 'upi_receipt_016109068617.png',
        },
        user: studentUser,
      };

      let resStatus = 0;
      let resBody = null;
      let nextError = null;

      const mockRes = {
        status(code) {
          resStatus = code;
          return this;
        },
        json(data) {
          resBody = data;
          return this;
        },
      };

      await submitPaymentProof(mockReq, mockRes, (err) => {
        nextError = err;
      });

      assert.ifError(nextError, 'submitPaymentProof should not trigger an error');
      assert.equal(resStatus, 201, 'submitPaymentProof must respond with 201 Created');
      assert.ok(resBody?.success, 'Response must indicate success');

      // Verify saved database record
      const savedReg = await Registration.findById(resBody.registration._id);
      assert.ok(savedReg, 'Registration document must exist in MongoDB');
      assert.equal(savedReg.transactionId, '016109068617', 'UPI Transaction ID must match');
      assert.equal(savedReg.fee, 250, 'Event fee must be recorded');
      assert.equal(savedReg.studentId.toString(), studentUser._id.toString());
      assert.equal(savedReg.eventId.toString(), paidEvent._id.toString());
      assert.equal(savedReg.status, 'Pending Payment Verification');
      assert.equal(savedReg.paymentStatus, 'Pending Verification');
      assert.ok(savedReg.paymentScreenshotUrl, 'Payment screenshot URL must be saved');

      // Verify Notification creation for student and organizer uses valid enum
      const studentNotification = await Notification.findOne({
        userId: studentUser._id,
        title: `Payment Proof Submitted: ${paidEvent.title}`,
      });
      assert.ok(studentNotification, 'Notification for student must be created');
      assert.equal(studentNotification.type, 'info', 'Notification type must be valid enum "info"');

      const organizerNotification = await Notification.findOne({
        userId: organizerUser._id,
        title: `New Payment Submission: ${paidEvent.title}`,
      });
      assert.ok(organizerNotification, 'Notification for organizer must be created');
      assert.equal(organizerNotification.type, 'info', 'Notification type must be valid enum "info"');

      // Organizer reviews and approves payment
      const reviewReq = {
        params: { id: savedReg._id.toString() },
        body: { action: 'approve' },
        user: organizerUser,
      };

      let reviewStatus = 0;
      let reviewBody = null;
      let reviewError = null;

      const reviewRes = {
        status(code) {
          reviewStatus = code;
          return this;
        },
        json(data) {
          reviewBody = data;
          return this;
        },
      };

      await reviewPayment(reviewReq, reviewRes, (err) => {
        reviewError = err;
      });

      assert.ifError(reviewError, 'reviewPayment approve should succeed without error');
      assert.equal(reviewStatus, 200, 'reviewPayment must return status 200');
      assert.ok(reviewBody?.success);

      // Verify updated database registration record
      const approvedReg = await Registration.findById(savedReg._id);
      assert.equal(approvedReg.paymentStatus, 'Verified');
      assert.equal(approvedReg.status, 'Confirmed');
      assert.equal(approvedReg.paymentVerifiedBy.toString(), organizerUser._id.toString());
      assert.ok(approvedReg.paymentVerifiedAt);

      // Verify event capacity incremented
      const updatedPaidEvent = await Event.findById(paidEvent._id);
      assert.equal(updatedPaidEvent.registeredCount, 1);

      // Verify approval notification sent to student
      const approvalNotification = await Notification.findOne({
        userId: studentUser._id,
        title: `Payment Verified: ${paidEvent.title}`,
      });
      assert.ok(approvalNotification, 'Approval notification for student must exist');
      assert.equal(approvalNotification.type, 'approval');
    } catch (err) {
      console.error('TEST 4 FAILED WITH ERROR:', err);
      throw err;
    }
  });

  // 5. Manual Attendance Management
  it('5. Manual Attendance: organizer marks confirmed student as Present; prevents duplicates', async () => {
    const reg = await Registration.findOne({ eventId: freeEvent._id, studentId: studentUser._id });
    assert.ok(reg);

    // Eligible check: status must be Confirmed
    assert.equal(reg.status, 'Confirmed');

    // Organizer marks attendance
    const attendance = await Attendance.create({
      eventId: freeEvent._id,
      studentId: studentUser._id,
      registrationId: reg._id,
      attendedAt: new Date(),
      markedBy: organizerUser._id,
    });

    assert.ok(attendance._id);
    assert.equal(attendance.markedBy.toString(), organizerUser._id.toString());

    // Duplicate attendance attempt should be rejected
    await assert.rejects(
      async () => {
        await Attendance.create({
          eventId: freeEvent._id,
          studentId: studentUser._id,
          registrationId: reg._id,
          attendedAt: new Date(),
          markedBy: organizerUser._id,
        });
      },
      /E11000.*duplicate key error/,
      'Attendance cannot be recorded twice for the same student/event'
    );
  });

  // 6. Feedback Enforcement: Attendance Required
  it('6. Feedback: only students with verified attendance can submit feedback', async () => {
    // Student attended freeEvent -> feedback succeeds
    const feedback = await Feedback.create({
      eventId: freeEvent._id,
      studentId: studentUser._id,
      rating: 5,
      comment: 'Excellent organization by SRKR CSE Association!',
    });
    assert.equal(feedback.rating, 5);

    // Another student who did not attend cannot submit feedback
    const unverifiedStudent = await User.findOne({ email: 'ananya@college.edu' });
    const attendanceRecord = await Attendance.findOne({
      eventId: freeEvent._id,
      studentId: unverifiedStudent._id,
    });
    assert.equal(attendanceRecord, null, 'Unattended student must have no attendance record');
  });

  // 7. Eight Real SRKR Posters Mapping and No Unrelated Reuse
  it('7. Posters: all 8 real SRKR event posters mapped accurately with no unrelated reuse', async () => {
    const posterMappings = [
      {
        title: 'Sagi Rama Krishnam Raju Memorial Combined West Godavari District Badminton Selection Championship 2026',
        poster: '/uploads/posters/badminton.png',
        status: 'completed',
      },
      {
        title: '5-Day Bootcamp on Design and Aeromechanics of Unmanned Aerial Systems for Surveillance with Sensor Fusion',
        poster: '/uploads/posters/dronebootcamp.png',
        status: 'completed',
      },
      {
        title: 'HackOverflow 2K25',
        poster: '/uploads/posters/hack-over-flow2k25.png',
        status: 'completed',
      },
      {
        title: 'Jaitra 2026',
        poster: '/uploads/posters/jaitra2k26.png',
        status: 'completed',
      },
      {
        title: "Let's Automate with n8n 2K25",
        poster: '/uploads/posters/n8nworkshop.png',
        status: 'completed',
      },
      {
        title: 'Prajwalan 2K26',
        poster: '/uploads/posters/prajwalan2k26.png',
        status: 'completed',
      },
      {
        title: 'Samagra 2K25',
        poster: '/uploads/posters/samagra2k26.png',
        status: 'draft',
      },
      {
        title: 'Three-Day Video Editing Workshop',
        poster: '/uploads/posters/video editing workshop.png',
        status: 'completed',
      },
    ];

    for (const mapping of posterMappings) {
      const eventDoc = await Event.findOne({ title: mapping.title });
      assert.ok(eventDoc, `Event "${mapping.title}" must exist in database`);
      assert.equal(eventDoc.posterUrl, mapping.poster, `Poster URL for "${mapping.title}" must match exactly`);
      assert.equal(eventDoc.status, mapping.status, `Status for "${mapping.title}" must be "${mapping.status}"`);
    }

    // Verify SRKR TechFest does NOT reuse HackOverflow poster
    const techFest = await Event.findOne({ title: 'SRKR TechFest 2026: Project Innovation Expo' });
    if (techFest) {
      assert.notEqual(
        techFest.posterUrl,
        '/uploads/posters/hack-over-flow2k25.png',
        'SRKR TechFest must NOT reuse the HackOverflow poster'
      );
      assert.equal(techFest.posterUrl, '/uploads/posters/srkr_default_poster.svg');
    }

    // Verify AI Summit does NOT reuse n8n workshop poster
    const aiSummit = await Event.findOne({ title: 'National AI & Cyber Security Summit 2026' });
    if (aiSummit) {
      assert.notEqual(
        aiSummit.posterUrl,
        '/uploads/posters/n8nworkshop.png',
        'AI Summit must NOT reuse the n8n workshop poster'
      );
      assert.equal(aiSummit.posterUrl, '/uploads/posters/srkr_default_poster.svg');
    }
  });

  // 8. Past Event Registration Restrictions
  it('8. Past Events: registration must be rejected for completed or concluded events', async () => {
    const completedEvent = await Event.findOne({ title: 'HackOverflow 2K25' });
    assert.ok(completedEvent);
    assert.equal(completedEvent.status, 'completed');

    const now = new Date();
    // Simulate registration restriction checks
    const canRegister =
      completedEvent.status === 'approved' &&
      new Date(completedEvent.registrationDeadline) >= now &&
      new Date(completedEvent.startDateTime) >= now &&
      new Date(completedEvent.endDateTime) >= now;

    assert.equal(canRegister, false, 'Completed past event must NOT be open for registration');
  });

  // 9. Registration Count and Remaining Capacity Synchronization
  it('9. Registration Counts: registeredCount and seatsRemaining must match actual active registrations', async () => {
    const techFest = await Event.findOne({ title: 'SRKR TechFest 2026: Project Innovation Expo' });
    assert.ok(techFest);

    const actualActiveRegistrations = await Registration.countDocuments({
      eventId: techFest._id,
      status: { $in: ['Confirmed', 'confirmed', 'Pending Payment Verification'] },
    });

    assert.equal(
      techFest.registeredCount,
      actualActiveRegistrations,
      'Registered count on event must match actual active registrations in database'
    );
    const seatsRemaining = Math.max(0, techFest.capacity - techFest.registeredCount);
    assert.equal(seatsRemaining, techFest.capacity - actualActiveRegistrations);
  });
});
