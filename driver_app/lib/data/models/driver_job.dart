class DriverJob {
  const DriverJob({
    required this.code,
    required this.customerName,
    required this.customerPhone,
    required this.pickupAddress,
    required this.recipientName,
    required this.recipientAddress,
    required this.recipientZone,
    required this.distanceKm,
    required this.status,
    required this.service,
    required this.weightKg,
    required this.fare,
    required this.method,
    required this.paymentStatus,
    required this.pickupWindow,
    required this.createdAt,
    this.codCollectionPoint = 'Drop-off',
    this.notes,
  });

  final String code;
  final String customerName;
  final String customerPhone;
  final String pickupAddress;
  final String recipientName;
  final String recipientAddress;
  final String recipientZone;
  final double distanceKm;
  final String status;
  final String service;
  final double weightKg;
  final int fare;
  final String method;
  final String paymentStatus;
  final String pickupWindow;
  final String codCollectionPoint;
  final String? notes;
  final DateTime createdAt;

  bool get isActive => status == 'Pickup' || status == 'Pengantaran';
  bool get isCompleted => status == 'Selesai';
  bool get hasIssue => status == 'Bermasalah';
  bool get isCod => method == 'COD';
  bool get canStartDelivery => status == 'Pickup';
  bool get canComplete => status == 'Pengantaran';
  bool get canReportIssue => isActive;

  String get statusLabel {
    return switch (status) {
      'Menunggu' => 'Menunggu validasi',
      'Divalidasi' => 'Menunggu driver',
      'Pickup' => 'Siap dijemput',
      'Pengantaran' => 'Dalam pengantaran',
      'Selesai' => 'Selesai',
      'Bermasalah' => 'Bermasalah',
      'Dibatalkan' => 'Dibatalkan',
      _ => status,
    };
  }

  String get actionLabel {
    if (canStartDelivery) return 'Konfirmasi pickup';
    if (canComplete) return 'Lanjutkan pengantaran';
    if (isCompleted) return 'Order selesai';
    if (hasIssue) return 'Kendala dilaporkan';
    return 'Menunggu admin';
  }

  String get serviceLabel => service == 'Frozen' ? 'Frozen' : 'Chilled';
  String get weightLabel =>
      '${weightKg.toStringAsFixed(weightKg % 1 == 0 ? 0 : 1)} kg';

  factory DriverJob.fromMap(Map<String, dynamic> map) {
    final customerJson = map['customers'];
    final customer = customerJson is Map<String, dynamic>
        ? customerJson
        : const <String, dynamic>{};
    final notes = (map['notes'] as String?)?.trim();

    return DriverJob(
      code: (map['code'] as String?) ?? '-',
      customerName:
          (map['customer_name'] as String?) ??
          (customer['name'] as String?) ??
          'Customer',
      customerPhone:
          (customer['phone'] as String?) ??
          (map['customer_phone'] as String?) ??
          '-',
      pickupAddress:
          (map['pickup_address'] as String?) ??
          (customer['pickup_address'] as String?) ??
          '-',
      recipientName: (map['recipient_name'] as String?) ?? '-',
      recipientAddress: (map['recipient_address'] as String?) ?? '-',
      recipientZone: (map['recipient_zone'] as String?) ?? '-',
      distanceKm: (map['distance_km'] as num?)?.toDouble() ?? 0,
      status: (map['status'] as String?) ?? 'Menunggu',
      service: (map['service'] as String?) ?? 'Frozen',
      weightKg: (map['weight_kg'] as num?)?.toDouble() ?? 0,
      fare: (map['fare'] as num?)?.toInt() ?? 0,
      method: (map['method'] as String?) ?? '-',
      paymentStatus: (map['payment_status'] as String?) ?? '-',
      pickupWindow: (map['pickup_window'] as String?) ?? '-',
      codCollectionPoint:
          (map['cod_collection_point'] as String?) ?? 'Drop-off',
      notes: notes == null || notes.isEmpty ? null : notes,
      createdAt:
          DateTime.tryParse((map['created_at'] as String?) ?? '')?.toLocal() ??
          DateTime.now(),
    );
  }
}
