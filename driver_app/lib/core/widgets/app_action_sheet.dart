import 'package:flutter/material.dart';

import '../theme/app_colors.dart';
import 'app_button.dart';

class ActionSheetResult {
  const ActionSheetResult({required this.confirmed, this.note = ''});

  final bool confirmed;
  final String note;
}

Future<ActionSheetResult?> showAppActionSheet(
  BuildContext context, {
  required String title,
  required String description,
  required String confirmLabel,
  bool danger = false,
  String? noteHint,
}) {
  return showModalBottomSheet<ActionSheetResult>(
    context: context,
    isScrollControlled: true,
    useSafeArea: true,
    builder: (context) => _ActionSheet(
      title: title,
      description: description,
      confirmLabel: confirmLabel,
      danger: danger,
      noteHint: noteHint,
    ),
  );
}

class _ActionSheet extends StatefulWidget {
  const _ActionSheet({
    required this.title,
    required this.description,
    required this.confirmLabel,
    required this.danger,
    this.noteHint,
  });

  final String title;
  final String description;
  final String confirmLabel;
  final bool danger;
  final String? noteHint;

  @override
  State<_ActionSheet> createState() => _ActionSheetState();
}

class _ActionSheetState extends State<_ActionSheet> {
  final _noteController = TextEditingController();

  @override
  void dispose() {
    _noteController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final bottom = MediaQuery.viewInsetsOf(context).bottom;
    return Padding(
      padding: EdgeInsets.only(bottom: bottom),
      child: SingleChildScrollView(
        child: Padding(
          padding: const EdgeInsets.fromLTRB(20, 10, 20, 20),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Center(
                child: Container(
                  width: 38,
                  height: 4,
                  decoration: BoxDecoration(
                    color: AppColors.lineStrong,
                    borderRadius: BorderRadius.circular(99),
                  ),
                ),
              ),
              const SizedBox(height: 20),
              Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Container(
                    width: 42,
                    height: 42,
                    decoration: BoxDecoration(
                      color: widget.danger
                          ? AppColors.dangerSoft
                          : AppColors.brandSoft,
                      borderRadius: BorderRadius.circular(14),
                    ),
                    child: Icon(
                      widget.danger
                          ? Icons.warning_amber_rounded
                          : Icons.verified_user_outlined,
                      color: widget.danger
                          ? AppColors.danger
                          : AppColors.brandDeep,
                      size: 21,
                    ),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          widget.title,
                          style: const TextStyle(
                            fontSize: 17,
                            fontWeight: FontWeight.w700,
                            letterSpacing: -0.3,
                          ),
                        ),
                        const SizedBox(height: 4),
                        Text(
                          widget.description,
                          style: const TextStyle(
                            fontSize: 11.5,
                            height: 1.5,
                            color: AppColors.inkMuted,
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
              if (widget.noteHint != null) ...[
                const SizedBox(height: 18),
                TextField(
                  controller: _noteController,
                  minLines: 3,
                  maxLines: 5,
                  textInputAction: TextInputAction.newline,
                  decoration: InputDecoration(
                    hintText: widget.noteHint,
                    alignLabelWithHint: true,
                  ),
                ),
              ],
              const SizedBox(height: 20),
              AppButton(
                label: widget.confirmLabel,
                variant: widget.danger
                    ? AppButtonVariant.danger
                    : AppButtonVariant.primary,
                onPressed: () => Navigator.of(context).pop(
                  ActionSheetResult(
                    confirmed: true,
                    note: _noteController.text.trim(),
                  ),
                ),
              ),
              const SizedBox(height: 8),
              AppButton(
                label: 'Batal',
                variant: AppButtonVariant.ghost,
                onPressed: () => Navigator.of(context).pop(
                  const ActionSheetResult(confirmed: false),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
