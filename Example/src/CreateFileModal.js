import React, {useState} from 'react';
import {
  Modal,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

export default function CreateFileModal({visible, onClose, onCreate}) {
  const [fileName, setFileName] = useState('my_note.txt');
  const [content, setContent] = useState(
    'Created inside VaultPicker\nTimestamp: ' + new Date().toISOString(),
  );

  const handleSave = () => {
    const trimmed = fileName.trim();
    if (!trimmed) {
      return;
    }
    onCreate(trimmed, content);
    setFileName('my_note.txt');
  };

  return (
    <Modal visible={visible} transparent animationType="fade">
      <View style={styles.backdrop}>
        <View style={styles.dialog}>
          <Text style={styles.title}>Create Workspace File</Text>
          <Text style={styles.label}>File Name (e.g. notes.txt, data.json)</Text>
          <TextInput
            value={fileName}
            onChangeText={setFileName}
            style={styles.input}
            placeholder="example.txt"
            placeholderTextColor="#6B7280"
            autoCapitalize="none"
          />

          <Text style={styles.label}>File Contents</Text>
          <TextInput
            value={content}
            onChangeText={setContent}
            style={[styles.input, styles.textArea]}
            multiline
            numberOfLines={4}
            placeholder="Write something..."
            placeholderTextColor="#6B7280"
          />

          <View style={styles.row}>
            <TouchableOpacity onPress={onClose} style={styles.cancelBtn}>
              <Text style={styles.cancelText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={handleSave} style={styles.saveBtn}>
              <Text style={styles.saveText}>Save File</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'center',
    padding: 20,
  },
  dialog: {
    backgroundColor: '#111827',
    borderRadius: 14,
    padding: 18,
    borderWidth: 1,
    borderColor: '#1F2937',
  },
  title: {
    color: '#F9FAFB',
    fontSize: 17,
    fontWeight: '700',
    marginBottom: 14,
  },
  label: {
    color: '#9CA3AF',
    fontSize: 12,
    marginBottom: 6,
  },
  input: {
    backgroundColor: '#0B1120',
    color: '#F9FAFB',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderWidth: 1,
    borderColor: '#1E293B',
    marginBottom: 12,
    fontSize: 14,
  },
  textArea: {
    minHeight: 90,
    textAlignVertical: 'top',
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: 4,
  },
  cancelBtn: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    marginRight: 8,
  },
  cancelText: {
    color: '#9CA3AF',
    fontWeight: '600',
  },
  saveBtn: {
    backgroundColor: '#2563EB',
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 8,
  },
  saveText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
});
