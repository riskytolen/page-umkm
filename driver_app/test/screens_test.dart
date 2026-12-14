import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:intl/date_symbol_data_local.dart';
import 'package:jams_driver/core/theme/app_theme.dart';
import 'package:jams_driver/data/models/driver_job.dart';
import 'package:jams_driver/data/models/driver_session.dart';
import 'package:jams_driver/features/auth/login_screen.dart';
import 'package:jams_driver/features/jobs/job_detail_screen.dart';
import 'package:jams_driver/features/jobs/jobs_screen.dart';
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
    expect(find.text('Mulai pengantaran'), findsOneWidget);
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
