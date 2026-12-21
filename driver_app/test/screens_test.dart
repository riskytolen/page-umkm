import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:intl/date_symbol_data_local.dart';
import 'package:jams_driver/core/theme/app_theme.dart';
import 'package:jams_driver/data/models/driver_job.dart';
import 'package:jams_driver/data/models/driver_session.dart';
import 'package:jams_driver/data/models/field_data.dart';
import 'package:jams_driver/features/auth/login_screen.dart';
import 'package:jams_driver/features/jobs/job_detail_screen.dart';
import 'package:jams_driver/features/jobs/jobs_screen.dart';
import 'package:jams_driver/features/readiness/fit_to_work_screen.dart';
import 'package:jams_driver/features/readiness/p2h_screen.dart';
import 'package:jams_driver/features/readiness/readiness_screen.dart';
import 'package:jams_driver/state/app_state.dart';

void main() {
  setUpAll(() async {
    await initializeDateFormatting('id_ID', null);
  });

  testWidgets('login screen tampil tanpa overflow di layar ponsel', (
    tester,
  ) async {
    _setPhoneSize(tester);
    final state = AppState()..booting = false;

    await tester.pumpWidget(_wrap(state, const LoginScreen()));
    await tester.pumpAndSettle();

    expect(find.text('JAMS Driver'), findsOneWidget);
    expect(find.text('Email'), findsOneWidget);
    expect(find.text('Password'), findsOneWidget);
    expect(find.text('Masuk'), findsOneWidget);
    expect(tester.takeException(), isNull);

    state.dispose();
  });

  testWidgets('login screen tetap muat di layar kecil saat ada error', (
    tester,
  ) async {
    tester.view.physicalSize = const Size(960, 1704);
    tester.view.devicePixelRatio = 3;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);

    final state = AppState()
      ..booting = false
      ..error = 'Email atau password salah.';

    await tester.pumpWidget(_wrap(state, const LoginScreen()));
    await tester.pumpAndSettle();

    expect(find.text('Email atau password salah.'), findsOneWidget);
    expect(find.text('Masuk'), findsOneWidget);
    expect(tester.takeException(), isNull);

    state.dispose();
  });

  testWidgets('job list dan detail tampil di layar ponsel', (tester) async {
    _setPhoneSize(tester);
    final state = _mockState();

    await tester.pumpWidget(_wrap(state, const JobsScreen()));
    await tester.pumpAndSettle();

    expect(find.text('Halo, Rizky'), findsOneWidget);
    expect(find.text('Dapur Beku Depok'), findsWidgets);
    expect(tester.takeException(), isNull);

    await tester.pumpWidget(
      _wrap(state, const JobDetailScreen(orderCode: 'SDD-000031')),
    );
    await tester.pumpAndSettle();

    expect(find.text('Detail job'), findsOneWidget);
    expect(find.text('Konfirmasi pickup'), findsOneWidget);
    expect(tester.takeException(), isNull);

    state.dispose();
  });

  testWidgets('halaman kesiapan dan formulir tampil di layar ponsel', (
    tester,
  ) async {
    _setPhoneSize(tester);
    final state = _mockState();

    await tester.pumpWidget(_wrap(state, const ReadinessScreen()));
    await tester.pumpAndSettle();
    expect(find.text('Kesiapan hari ini'), findsOneWidget);
    expect(find.text('Siap bertugas'), findsOneWidget);
    expect(tester.takeException(), isNull);

    await tester.pumpWidget(_wrap(state, const FitToWorkScreen()));
    await tester.pumpAndSettle();
    expect(find.text(fitToWorkQuestions.first.text), findsOneWidget);
    expect(find.text('Ya'), findsWidgets);
    expect(tester.takeException(), isNull);

    await tester.pumpWidget(_wrap(state, const P2HScreen()));
    await tester.pumpAndSettle();
    expect(find.text('P2H Kendaraan'), findsOneWidget);
    expect(find.text('Kritis'), findsWidgets);
    expect(tester.takeException(), isNull);

    state.dispose();
  });
}

AppState _mockState() {
  return AppState()
    ..booting = false
    ..session = const DriverSession(
      profile: DriverProfile(
        id: 'profile-1',
        email: 'rizky@jams.id',
        fullName: 'Rizky Pratama',
      ),
      driver: DriverInfo(
        id: 'driver-1',
        name: 'Rizky Pratama',
        phone: '0812-3456-7890',
        area: 'Depok',
        status: 'Aktif',
        fit: 'Lulus',
        rating: 4.9,
        completedToday: 4,
        vehicle: DriverVehicle(
          id: 'vehicle-1',
          plate: 'B 9021 KZ',
          type: 'Van',
          capacityKg: 120,
          coldChain: true,
          p2h: 'Lulus',
          odometerKm: 32000,
        ),
      ),
    )
    ..readiness = DriverReadiness(
      operationalDate: '2026-12-14',
      driverId: 'driver-1',
      vehicleId: 'vehicle-1',
      fit: const FitCheck(
        id: 'fit-1',
        operationalDate: '2026-12-14',
        passed: true,
        answers: {'q1': true, 'q2': true, 'q3': true, 'q4': true, 'q5': true},
      ),
      p2h: const P2HCheck(
        id: 'p2h-1',
        vehicleId: 'vehicle-1',
        operationalDate: '2026-12-14',
        checkedAt: null,
        odometerKm: 32000,
        blocked: false,
        hasFindings: false,
        items: [],
        checklistVersion: 1,
      ),
      thresholds: const [
        TemperatureThreshold(
          id: 'threshold-1',
          service: 'Frozen',
          minC: -25,
          maxC: -18,
          effectiveFrom: null,
        ),
        TemperatureThreshold(
          id: 'threshold-2',
          service: 'Chilled',
          minC: 0,
          maxC: 4,
          effectiveFrom: null,
        ),
      ],
    )
    ..p2hChecklist = const [
      P2HChecklistItem(
        code: 'brakes',
        label: 'Rem utama dan rem parkir berfungsi normal',
        vehicleTypes: ['Motor', 'Van', 'Pickup'],
        coldChainOnly: false,
        critical: true,
        sortOrder: 10,
        version: 1,
      ),
      P2HChecklistItem(
        code: 'support',
        label: 'Klakson, wiper, dokumen, dan perlengkapan darurat memadai',
        vehicleTypes: ['Motor', 'Van', 'Pickup'],
        coldChainOnly: false,
        critical: false,
        sortOrder: 20,
        version: 1,
      ),
    ]
    ..temperatureReadings = [
      TemperatureReading(
        id: 'temp-1',
        orderCode: 'SDD-000031',
        stage: 'awal',
        tempC: -19.5,
        minC: -25,
        maxC: -18,
        isDeviation: false,
        checkedAt: DateTime(2026, 12, 14, 9, 30),
      ),
    ]
    ..jobs = [
      DriverJob(
        code: 'SDD-000031',
        customerName: 'Dapur Beku Depok',
        customerPhone: '0812-1111-2222',
        pickupAddress: 'Jl. Margonda Raya No. 42, Depok',
        recipientName: 'Ibu Ratna',
        recipientAddress: 'Jl. Melati No. 10, Sukmajaya',
        recipientZone: 'Sukmajaya',
        distanceKm: 6.4,
        status: 'Pickup',
        service: 'Frozen',
        weightKg: 8,
        fare: 120000,
        method: 'Transfer',
        paymentStatus: 'Lunas',
        pickupWindow: '11:00 – 13:00',
        createdAt: DateTime(2026, 12, 14, 9),
      ),
    ];
}

Widget _wrap(AppState state, Widget home) {
  return AppScope(
    state: state,
    child: MaterialApp(
      debugShowCheckedModeBanner: false,
      theme: AppTheme.light,
      home: home,
    ),
  );
}

void _setPhoneSize(WidgetTester tester) {
  tester.view.physicalSize = const Size(1170, 2532);
  tester.view.devicePixelRatio = 3;
  addTearDown(tester.view.resetPhysicalSize);
  addTearDown(tester.view.resetDevicePixelRatio);
}
