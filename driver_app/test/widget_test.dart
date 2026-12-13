import 'package:flutter_test/flutter_test.dart';
import 'package:jams_driver/app.dart';

void main() {
  testWidgets('menampilkan panduan konfigurasi saat key belum diisi', (
    tester,
  ) async {
    await tester.pumpWidget(const ConfigMissingApp());

    expect(find.text('Konfigurasi belum lengkap'), findsOneWidget);
    expect(find.textContaining('SUPABASE_URL'), findsOneWidget);
  });
}
