import 'dart:typed_data';

import 'package:flutter/material.dart';
import 'package:image_picker/image_picker.dart';

import '../theme/app_colors.dart';

const int maxEvidenceBytes = 5 * 1024 * 1024;

Future<Uint8List?> pickEvidencePhoto(BuildContext context) async {
  try {
    final file = await ImagePicker().pickImage(
      source: ImageSource.camera,
      maxWidth: 1600,
      imageQuality: 75,
      preferredCameraDevice: CameraDevice.rear,
    );
    if (file == null) return null;
    final bytes = await file.readAsBytes();
    if (bytes.length > maxEvidenceBytes) {
      if (context.mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Ukuran foto melebihi batas 5 MB.')),
        );
      }
      return null;
    }
    return bytes;
  } catch (_) {
    if (context.mounted) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Kamera tidak dapat dibuka. Coba lagi.')),
      );
    }
    return null;
  }
}

class EvidencePicker extends StatelessWidget {
  const EvidencePicker({
    super.key,
    required this.label,
    required this.bytes,
    required this.onChanged,
    this.requiredPhoto = false,
    this.helper,
  });

  final String label;
  final Uint8List? bytes;
  final ValueChanged<Uint8List?> onChanged;
  final bool requiredPhoto;
  final String? helper;

  Future<void> _pick(BuildContext context) async {
    final selected = await pickEvidencePhoto(context);
    if (selected != null) onChanged(selected);
  }

  @override
  Widget build(BuildContext context) {
    final hasPhoto = bytes != null;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          children: [
            Text(
              label,
              style: const TextStyle(
                fontSize: 11.5,
                fontWeight: FontWeight.w600,
                color: AppColors.inkSoft,
              ),
            ),
            if (requiredPhoto)
              const Text(
                ' *',
                style: TextStyle(color: AppColors.danger, fontSize: 11.5),
              ),
          ],
        ),
        if (helper != null) ...[
          const SizedBox(height: 3),
          Text(
            helper!,
            style: const TextStyle(
              fontSize: 10,
              height: 1.35,
              color: AppColors.inkMuted,
            ),
          ),
        ],
        const SizedBox(height: 7),
        if (hasPhoto)
          Container(
            decoration: BoxDecoration(
              borderRadius: BorderRadius.circular(14),
              border: Border.all(color: AppColors.lineStrong),
              color: AppColors.ink,
            ),
            clipBehavior: Clip.antiAlias,
            child: Column(
              children: [
                Image.memory(
                  bytes!,
                  height: 150,
                  width: double.infinity,
                  fit: BoxFit.cover,
                ),
                Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 10,
                    vertical: 6,
                  ),
                  color: AppColors.surface,
                  child: Row(
                    children: [
                      TextButton.icon(
                        onPressed: () => _pick(context),
                        icon: const Icon(Icons.camera_alt_outlined, size: 16),
                        label: const Text('Ganti foto'),
                        style: TextButton.styleFrom(
                          foregroundColor: AppColors.brandDeep,
                          textStyle: const TextStyle(
                            fontSize: 11,
                            fontWeight: FontWeight.w600,
                          ),
                        ),
                      ),
                      const Spacer(),
                      TextButton.icon(
                        onPressed: () => onChanged(null),
                        icon: const Icon(
                          Icons.delete_outline_rounded,
                          size: 16,
                        ),
                        label: const Text('Hapus'),
                        style: TextButton.styleFrom(
                          foregroundColor: AppColors.danger,
                          textStyle: const TextStyle(
                            fontSize: 11,
                            fontWeight: FontWeight.w600,
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          )
        else
          Material(
            color: AppColors.surface,
            borderRadius: BorderRadius.circular(14),
            child: InkWell(
              onTap: () => _pick(context),
              borderRadius: BorderRadius.circular(14),
              child: Container(
                width: double.infinity,
                padding: const EdgeInsets.symmetric(vertical: 18),
                decoration: BoxDecoration(
                  borderRadius: BorderRadius.circular(14),
                  border: Border.all(color: AppColors.lineStrong),
                ),
                child: const Column(
                  children: [
                    Icon(
                      Icons.photo_camera_outlined,
                      size: 23,
                      color: AppColors.inkMuted,
                    ),
                    SizedBox(height: 6),
                    Text(
                      'Ambil foto',
                      style: TextStyle(
                        fontSize: 11.5,
                        fontWeight: FontWeight.w600,
                        color: AppColors.inkSoft,
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ),
      ],
    );
  }
}
