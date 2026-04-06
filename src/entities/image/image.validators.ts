import type { ValidationIssue } from '@/engine/validation/types';
import { imageSchema } from '@shared/image';
import { appConfig } from '@config/app.config';

/**
 * Validate an ImageAsset entity against its schema + semantic rules.
 */
export function validateImage(data: unknown, nodeId: string): ValidationIssue[] {
  const issues: ValidationIssue[] = [];

  const result = imageSchema.safeParse(data);
  if (!result.success) {
    for (const err of result.error.issues) {
      issues.push({
        severity: 'error',
        nodeId,
        field: err.path.join('.'),
        message: err.message,
        checkId: 'image.schema',
      });
    }
    return issues;
  }

  const img = result.data;

  // Dimension checks
  if (img.width > appConfig.imagen.maxDimension || img.height > appConfig.imagen.maxDimension) {
    issues.push({
      severity: 'warning',
      nodeId,
      field: 'width',
      message: `Image dimensions (${img.width}x${img.height}) exceed recommended maximum of ${appConfig.imagen.maxDimension}px.`,
      checkId: 'image.dimensionsTooLarge',
    });
  }

  if (img.width < appConfig.imagen.minDimension || img.height < appConfig.imagen.minDimension) {
    issues.push({
      severity: 'warning',
      nodeId,
      field: 'width',
      message: `Image dimensions (${img.width}x${img.height}) below recommended minimum of ${appConfig.imagen.minDimension}px.`,
      checkId: 'image.dimensionsTooSmall',
    });
  }

  // File size check
  if (img.sizeBytes > appConfig.imagen.maxFileSizeBytes) {
    issues.push({
      severity: 'error',
      nodeId,
      field: 'sizeBytes',
      message: `Image file size (${(img.sizeBytes / 1024 / 1024).toFixed(1)}MB) exceeds maximum of ${appConfig.imagen.maxFileSizeBytes / 1024 / 1024}MB.`,
      checkId: 'image.fileTooLarge',
    });
  }

  // Caption validation
  if (!img.caption || !img.caption.text) {
    issues.push({
      severity: 'info',
      nodeId,
      field: 'caption',
      message: 'Image has no caption. Consider running vision describe to auto-generate one.',
      checkId: 'image.noCaption',
    });
  }

  // Orphan check (no attached nodes)
  if (img.attachedNodeIds.length === 0) {
    issues.push({
      severity: 'info',
      nodeId,
      field: 'attachedNodeIds',
      message: 'Image is not attached to any entity node. It will be flagged as orphan on export.',
      checkId: 'image.orphan',
    });
  }

  return issues;
}
