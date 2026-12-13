import React from 'react';
import {
  Image,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  formatBytes,
  formatTimestamp,
  getFileBadge,
  isImageFile,
  isTextFile,
} from './fileUtils';

export default function FileInspectorCard({
  details,
  previewText,
  onDelete,
  onClose,
}) {
  if (!details) {
    return null;
  }

  const badge = getFileBadge(details.extension, details.isDirectory);
  const showImage = !details.isDirectory && isImageFile(details.extension, details.mimeType);
  const showText = !details.isDirectory && isTextFile(details.extension, details.mimeType);

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <View style={[styles.badge, {backgroundColor: badge.bg}]}>
          <Text style={[styles.badgeText, {color: badge.color}]}>{badge.label}</Text>
        </View>
        <View style={styles.titleBlock}>
          <Text style={styles.fileName} numberOfLines={1}>
            {details.name}
          </Text>
          <Text style={styles.filePath} numberOfLines={2}>
            {details.path}
          </Text>
        </View>
        <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
          <Text style={styles.closeBtnText}>✕</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.metaGrid}>
        <View style={styles.metaItem}>
          <Text style={styles.metaLabel}>SIZE</Text>
          <Text style={styles.metaValue}>{formatBytes(details.size)}</Text>
        </View>
        <View style={styles.metaItem}>
          <Text style={styles.metaLabel}>MIME TYPE</Text>
          <Text style={styles.metaValue} numberOfLines={1}>
            {details.mimeType || 'unknown'}
          </Text>
        </View>
        <View style={styles.metaItem}>
          <Text style={styles.metaLabel}>PERMISSIONS</Text>
          <Text style={styles.metaValue}>
            {details.canRead ? 'R' : '-'} / {details.canWrite ? 'W' : '-'}
            {details.isHidden ? ' (Hidden)' : ''}
          </Text>
        </View>
        <View style={styles.metaItem}>
          <Text style={styles.metaLabel}>MODIFIED</Text>
          <Text style={styles.metaValue} numberOfLines={1}>
            {formatTimestamp(details.lastModified)}
          </Text>
        </View>
      </View>

      {details.sha256 ? (
        <View style={styles.hashBox}>
          <Text style={styles.hashLabel}>NATIVE SHA-256 CHECKSUM</Text>
          <Text style={styles.hashValue} selectable>
            {details.sha256}
          </Text>
        </View>
      ) : null}

      {showImage ? (
        <View style={styles.previewContainer}>
          <Text style={styles.previewTitle}>IMAGE PREVIEW</Text>
          <Image
            source={{uri: `file://${details.path}`}}
            style={styles.imagePreview}
            resizeMode="contain"
          />
        </View>
      ) : null}

      {showText && previewText !== null ? (
        <View style={styles.previewContainer}>
          <Text style={styles.previewTitle}>CONTENT PREVIEW</Text>
          <View style={styles.codeBox}>
            <Text style={styles.codeText}>
              {previewText || '(empty file)'}
            </Text>
          </View>
        </View>
      ) : null}

      <View style={styles.actionsRow}>
        <TouchableOpacity
          onPress={() => onDelete(details)}
          style={styles.deleteBtn}>
          <Text style={styles.deleteBtnText}>Delete File</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#111827',
    borderRadius: 14,
    padding: 14,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#1F2937',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 10,
    marginRight: 10,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '700',
  },
  titleBlock: {
    flex: 1,
  },
  fileName: {
    color: '#F9FAFB',
    fontSize: 16,
    fontWeight: '700',
  },
  filePath: {
    color: '#9CA3AF',
    fontSize: 11,
    marginTop: 2,
  },
  closeBtn: {
    padding: 6,
    marginLeft: 6,
  },
  closeBtnText: {
    color: '#9CA3AF',
    fontSize: 16,
    fontWeight: '600',
  },
  metaGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: -4,
    marginBottom: 10,
  },
  metaItem: {
    width: '50%',
    paddingHorizontal: 4,
    marginBottom: 8,
  },
  metaLabel: {
    color: '#6B7280',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.6,
  },
  metaValue: {
    color: '#E5E7EB',
    fontSize: 13,
    fontWeight: '500',
    marginTop: 2,
  },
  hashBox: {
    backgroundColor: '#0B1120',
    borderRadius: 8,
    padding: 10,
    borderWidth: 1,
    borderColor: '#1E293B',
    marginBottom: 10,
  },
  hashLabel: {
    color: '#38BDF8',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.6,
    marginBottom: 4,
  },
  hashValue: {
    color: '#CBD5E1',
    fontSize: 11,
    fontFamily: 'monospace',
  },
  previewContainer: {
    marginTop: 4,
    marginBottom: 10,
  },
  previewTitle: {
    color: '#6B7280',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.6,
    marginBottom: 6,
  },
  imagePreview: {
    width: '100%',
    height: 150,
    borderRadius: 8,
    backgroundColor: '#0B1120',
  },
  codeBox: {
    backgroundColor: '#0B1120',
    borderRadius: 8,
    padding: 10,
    borderWidth: 1,
    borderColor: '#1E293B',
  },
  codeText: {
    color: '#A7F3D0',
    fontSize: 12,
    fontFamily: 'monospace',
    lineHeight: 17,
  },
  actionsRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: 4,
  },
  deleteBtn: {
    backgroundColor: '#7F1D1D',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
  },
  deleteBtnText: {
    color: '#FCA5A5',
    fontSize: 12,
    fontWeight: '700',
  },
});
