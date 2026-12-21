import 'dart:typed_data';

double _asDouble(Object? value, [double fallback = 0]) {
  if (value is num) return value.toDouble();
  if (value is String) return double.tryParse(value) ?? fallback;
  return fallback;
}

int _asInt(Object? value, [int fallback = 0]) {
  if (value is int) return value;
  if (value is num) return value.toInt();
  if (value is String) return int.tryParse(value) ?? fallback;
  return fallback;
}

DateTime? _asDate(Object? value) {
  if (value is! String || value.isEmpty) return null;
  return DateTime.tryParse(value)?.toLocal();
}

class FitCheck {
  const FitCheck({
    required this.id,
    required this.operationalDate,
    required this.passed,
    required this.answers,
    this.note,
    this.checkedAt,
  });

  final String id;
  final String operationalDate;
  final bool passed;
  final Map<String, bool> answers;
  final String? note;
  final DateTime? checkedAt;

  factory FitCheck.fromMap(Map<String, dynamic> map) {
    final rawAnswers = map['answers'];
    final answers = <String, bool>{};
    if (rawAnswers is Map) {
      for (final entry in rawAnswers.entries) {
        if (entry.value is bool) {
          answers[entry.key.toString()] = entry.value as bool;
        }
      }
    }
    return FitCheck(
      id: (map['id'] as String?) ?? '',
      operationalDate: (map['operational_date'] as String?) ?? '',
      passed: map['passed'] == true,
      answers: answers,
      note: (map['note'] as String?)?.trim(),
      checkedAt: _asDate(map['checked_at']),
    );
  }
}

class P2HChecklistItem {
  const P2HChecklistItem({
    required this.code,
    required this.label,
    required this.vehicleTypes,
    required this.coldChainOnly,
    required this.critical,
    required this.sortOrder,
    required this.version,
  });

  final String code;
  final String label;
  final List<String> vehicleTypes;
  final bool coldChainOnly;
  final bool critical;
  final int sortOrder;
  final int version;

  bool appliesTo({required String vehicleType, required bool coldChain}) {
    if (!vehicleTypes.contains(vehicleType)) return false;
    return !coldChainOnly || coldChain;
  }

  factory P2HChecklistItem.fromMap(Map<String, dynamic> map) {
    final rawTypes = map['vehicle_types'];
    final types = rawTypes is List
        ? rawTypes.map((item) => item.toString()).toList(growable: false)
        : const <String>['Motor', 'Van', 'Pickup'];
    return P2HChecklistItem(
      code: (map['code'] as String?) ?? '',
      label: (map['label'] as String?) ?? '',
      vehicleTypes: types,
      coldChainOnly: map['cold_chain_only'] == true,
      critical: map['critical'] == true,
      sortOrder: _asInt(map['sort_order']),
      version: _asInt(map['version'], 1),
    );
  }
}

class P2HItemResult {
  const P2HItemResult({
    required this.code,
    required this.label,
    required this.critical,
    required this.status,
    this.note,
  });

  final String code;
  final String label;
  final bool critical;
  final String status;
  final String? note;

  factory P2HItemResult.fromMap(Map<String, dynamic> map) {
    return P2HItemResult(
      code: (map['code'] as String?) ?? '',
      label: (map['label'] as String?) ?? '',
      critical: map['critical'] == true,
      status: (map['status'] as String?) ?? 'Tidak baik',
      note: (map['note'] as String?)?.trim(),
    );
  }
}

class P2HCheck {
  const P2HCheck({
    required this.id,
    required this.vehicleId,
    required this.operationalDate,
    required this.checkedAt,
    required this.odometerKm,
    required this.blocked,
    required this.hasFindings,
    required this.items,
    required this.checklistVersion,
    this.note,
  });

  final String id;
  final String vehicleId;
  final String operationalDate;
  final DateTime? checkedAt;
  final int odometerKm;
  final bool blocked;
  final bool hasFindings;
  final List<P2HItemResult> items;
  final int checklistVersion;
  final String? note;

  factory P2HCheck.fromMap(Map<String, dynamic> map) {
    final rawItems = map['items'];
    final items = <P2HItemResult>[];
    if (rawItems is List) {
      for (final raw in rawItems) {
        if (raw is Map) {
          items.add(P2HItemResult.fromMap(Map<String, dynamic>.from(raw)));
        }
      }
    }
    return P2HCheck(
      id: (map['id'] as String?) ?? '',
      vehicleId: (map['vehicle_id'] as String?) ?? '',
      operationalDate: (map['operational_date'] as String?) ?? '',
      checkedAt: _asDate(map['checked_at']),
      odometerKm: _asInt(map['odometer_km']),
      blocked: map['blocked'] == true,
      hasFindings: map['has_findings'] == true,
      items: items,
      checklistVersion: _asInt(map['checklist_version'], 1),
      note: (map['note'] as String?)?.trim(),
    );
  }
}

class TemperatureThreshold {
  const TemperatureThreshold({
    required this.id,
    required this.service,
    required this.minC,
    required this.maxC,
    required this.effectiveFrom,
    this.note,
  });

  final String id;
  final String service;
  final double minC;
  final double maxC;
  final DateTime? effectiveFrom;
  final String? note;

  factory TemperatureThreshold.fromMap(Map<String, dynamic> map) {
    return TemperatureThreshold(
      id: (map['id'] as String?) ?? '',
      service: (map['service'] as String?) ?? 'Frozen',
      minC: _asDouble(map['min_c']),
      maxC: _asDouble(map['max_c']),
      effectiveFrom: _asDate(map['effective_from']),
      note: (map['note'] as String?)?.trim(),
    );
  }
}

class TemperatureReading {
  const TemperatureReading({
    required this.id,
    required this.orderCode,
    required this.stage,
    required this.tempC,
    required this.minC,
    required this.maxC,
    required this.isDeviation,
    required this.checkedAt,
    this.decision,
    this.decisionNote,
  });

  final String id;
  final String orderCode;
  final String stage;
  final double tempC;
  final double minC;
  final double maxC;
  final bool isDeviation;
  final DateTime? checkedAt;
  final String? decision;
  final String? decisionNote;

  bool get allowed => !isDeviation || decision == 'Lanjut';

  bool get blockedByDeviation => isDeviation && decision == null;

  bool get rejected => isDeviation && decision == 'Tolak';

  factory TemperatureReading.fromMap(
    Map<String, dynamic> map, {
    required String orderCode,
  }) {
    return TemperatureReading(
      id: (map['id'] as String?) ?? '',
      orderCode: orderCode,
      stage: (map['stage'] as String?) ?? 'awal',
      tempC: _asDouble(map['temp_c']),
      minC: _asDouble(map['min_c']),
      maxC: _asDouble(map['max_c']),
      isDeviation: map['is_deviation'] == true,
      checkedAt: _asDate(map['checked_at']),
      decision: map['decision'] as String?,
      decisionNote: (map['decision_note'] as String?)?.trim(),
    );
  }
}

class OrderProof {
  const OrderProof({
    required this.id,
    required this.orderCode,
    required this.type,
    required this.createdAt,
    this.actualWeightKg,
    this.recipientName,
    this.note,
  });

  final String id;
  final String orderCode;
  final String type;
  final DateTime? createdAt;
  final double? actualWeightKg;
  final String? recipientName;
  final String? note;

  factory OrderProof.fromMap(
    Map<String, dynamic> map, {
    required String orderCode,
  }) {
    final weight = map['actual_weight_kg'];
    return OrderProof(
      id: (map['id'] as String?) ?? '',
      orderCode: orderCode,
      type: (map['proof_type'] as String?) ?? 'pickup',
      createdAt: _asDate(map['created_at']),
      actualWeightKg: weight == null ? null : _asDouble(weight),
      recipientName: (map['recipient_name'] as String?)?.trim(),
      note: (map['note'] as String?)?.trim(),
    );
  }
}

class CashReceipt {
  const CashReceipt({
    required this.id,
    required this.orderCode,
    required this.amount,
    required this.collectionPoint,
    required this.receivedAt,
    this.note,
    this.reconciledAt,
  });

  final String id;
  final String orderCode;
  final int amount;
  final String collectionPoint;
  final DateTime? receivedAt;
  final String? note;
  final DateTime? reconciledAt;

  bool get reconciled => reconciledAt != null;

  factory CashReceipt.fromMap(
    Map<String, dynamic> map, {
    required String orderCode,
  }) {
    return CashReceipt(
      id: (map['id'] as String?) ?? '',
      orderCode: orderCode,
      amount: _asInt(map['amount']),
      collectionPoint: (map['collection_point'] as String?) ?? 'Drop-off',
      receivedAt: _asDate(map['received_at']),
      note: (map['note'] as String?)?.trim(),
      reconciledAt: _asDate(map['reconciled_at']),
    );
  }
}

class DriverReadiness {
  const DriverReadiness({
    required this.operationalDate,
    required this.driverId,
    required this.thresholds,
    this.vehicleId,
    this.fit,
    this.p2h,
  });

  final String operationalDate;
  final String driverId;
  final String? vehicleId;
  final FitCheck? fit;
  final P2HCheck? p2h;
  final List<TemperatureThreshold> thresholds;

  TemperatureThreshold? thresholdFor(String service) {
    for (final item in thresholds) {
      if (item.service == service) return item;
    }
    return null;
  }

  bool get fitPassed => fit?.passed == true;
  bool get p2hPassed => p2h != null && !p2h!.blocked;

  factory DriverReadiness.fromMap(Map<String, dynamic> map) {
    final rawFit = map['fit'];
    final rawP2h = map['p2h'];
    final rawThresholds = map['thresholds'];
    final thresholds = <TemperatureThreshold>[];
    if (rawThresholds is List) {
      for (final raw in rawThresholds) {
        if (raw is Map) {
          thresholds.add(
            TemperatureThreshold.fromMap(Map<String, dynamic>.from(raw)),
          );
        }
      }
    }
    return DriverReadiness(
      operationalDate: (map['operational_date'] as String?) ?? '',
      driverId: (map['driver_id'] as String?) ?? '',
      vehicleId: map['vehicle_id'] as String?,
      fit: rawFit is Map
          ? FitCheck.fromMap(Map<String, dynamic>.from(rawFit))
          : null,
      p2h: rawP2h is Map
          ? P2HCheck.fromMap(Map<String, dynamic>.from(rawP2h))
          : null,
      thresholds: thresholds,
    );
  }
}

class P2HAnswerDraft {
  const P2HAnswerDraft({
    required this.code,
    required this.status,
    this.note,
    this.photoBytes,
  });

  final String code;
  final String status;
  final String? note;
  final Uint8List? photoBytes;
}
