import React, {useCallback, useEffect, useMemo, useState} from 'react';
import {
  Alert,
  Platform,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import RNFileSelector from 'react-native-file-selector';
import RNFS from 'react-native-fs';
import CreateFileModal from './src/CreateFileModal';
import FileInspectorCard from './src/FileInspectorCard';
import {
  FILTER_PRESETS,
  formatBytes,
  getFileBadge,
  getRootPresets,
  isTextFile,
  seedSampleWorkspace,
} from './src/fileUtils';

export default function App() {
  const rootPresets = useMemo(() => getRootPresets(), []);
  const [selectedRoot, setSelectedRoot] = useState(rootPresets[0]);
  const [selectedFilter, setSelectedFilter] = useState(FILTER_PRESETS[0]);
  const [hiddenFiles, setHiddenFiles] = useState(false);
  const [filterDirectories, setFilterDirectories] = useState(false);
  const [closeMenu, setCloseMenu] = useState(true);

  const [dirEntries, setDirEntries] = useState([]);
  const [selectedDetails, setSelectedDetails] = useState(null);
  const [previewText, setPreviewText] = useState(null);
  const [recentFiles, setRecentFiles] = useState([]);
  const [statusMsg, setStatusMsg] = useState('Ready');
  const [createModalVisible, setCreateModalVisible] = useState(false);

  const loadDirectory = useCallback(async dirPath => {
    try {
      const exists = await RNFS.exists(dirPath);
      if (!exists) {
        setDirEntries([]);
        return;
      }
      const items = await RNFS.readDir(dirPath);
      const sorted = [...items].sort((a, b) => {
        if (a.isDirectory() !== b.isDirectory()) {
          return a.isDirectory() ? -1 : 1;
        }
        return a.name.localeCompare(b.name);
      });
      setDirEntries(sorted);
    } catch (err) {
      setDirEntries([]);
      setStatusMsg(`Cannot read directory: ${err.message}`);
    }
  }, []);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        await seedSampleWorkspace(RNFS.DocumentDirectoryPath);
      } catch (err) {
        if (mounted) {
          setStatusMsg(`Sample seed error: ${err.message}`);
        }
      }
      if (mounted) {
        await loadDirectory(selectedRoot.path);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [loadDirectory, selectedRoot.path]);

  const inspectFilePath = useCallback(async filePath => {
    try {
      setStatusMsg('Inspecting file natively...');
      let details = await RNFileSelector.getFileDetails(filePath);
      if (!details) {
        const stat = await RNFS.stat(filePath);
        const name = filePath.split('/').pop() || filePath;
        const ext = name.includes('.') ? name.split('.').pop().toLowerCase() : '';
        details = {
          name,
          path: filePath,
          size: Number(stat.size) || 0,
          lastModified: stat.mtime ? new Date(stat.mtime).getTime() : Date.now(),
          isDirectory: stat.isDirectory(),
          isHidden: name.startsWith('.'),
          canRead: true,
          canWrite: true,
          extension: ext,
          mimeType: stat.isDirectory() ? 'inode/directory' : 'application/octet-stream',
          sha256: null,
        };
      }

      let snippet = null;
      if (!details.isDirectory && isTextFile(details.extension, details.mimeType)) {
        try {
          const raw = await RNFS.readFile(details.path, 'utf8');
          snippet = raw.length > 1500 ? `${raw.slice(0, 1500)}\n... (truncated)` : raw;
        } catch (readErr) {
          snippet = `[Unable to read text: ${readErr.message}]`;
        }
      }

      setSelectedDetails(details);
      setPreviewText(snippet);
      setRecentFiles(prev => {
        const filtered = prev.filter(item => item.path !== details.path);
        return [details, ...filtered].slice(0, 6);
      });
      setStatusMsg(`Inspected ${details.name}`);
    } catch (err) {
      setStatusMsg(`Inspection failed: ${err.message}`);
    }
  }, []);

  const handleOpenPicker = async () => {
    setStatusMsg('Opening native MaterialFilePicker...');
    const filterValue =
      Platform.OS === 'ios' ? selectedFilter.ios : selectedFilter.android;

    const pickedPath = await RNFileSelector.ShowAsync({
      path: selectedRoot.path,
      filter: filterValue,
      filterDirectories,
      hiddenFiles,
      closeMenu,
      title: `Select (${selectedFilter.label})`,
      editable: true,
    });

    if (pickedPath) {
      await inspectFilePath(pickedPath);
      await loadDirectory(selectedRoot.path);
    } else {
      setStatusMsg('Picker cancelled');
    }
  };

  const handleCreateFile = async (fileName, content) => {
    try {
      const targetPath = `${selectedRoot.path}/${fileName}`;
      await RNFS.writeFile(targetPath, content, 'utf8');
      setCreateModalVisible(false);
      await loadDirectory(selectedRoot.path);
      await inspectFilePath(targetPath);
    } catch (err) {
      Alert.alert('Create Failed', err.message);
    }
  };

  const handleDeleteFile = details => {
    Alert.alert(
      'Delete File',
      `Are you sure you want to delete "${details.name}"?`,
      [
        {text: 'Cancel', style: 'cancel'},
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await RNFS.unlink(details.path);
              setSelectedDetails(null);
              setPreviewText(null);
              setRecentFiles(prev => prev.filter(f => f.path !== details.path));
              await loadDirectory(selectedRoot.path);
              setStatusMsg(`Deleted ${details.name}`);
            } catch (err) {
              Alert.alert('Delete Failed', err.message);
            }
          },
        },
      ],
    );
  };

  const totalSize = useMemo(
    () => dirEntries.reduce((sum, item) => sum + (Number(item.size) || 0), 0),
    [dirEntries],
  );

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" backgroundColor="#030712" />
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.contentContainer}>
        {/* Header */}
        <View style={styles.heroCard}>
          <View style={styles.heroTopRow}>
            <View>
              <Text style={styles.appTitle}>VaultPicker</Text>
              <Text style={styles.appSubtitle}>
                Native Android File Selector & SHA-256 Inspector
              </Text>
            </View>
            <View style={styles.statsPill}>
              <Text style={styles.statsText}>
                {dirEntries.length} items · {formatBytes(totalSize)}
              </Text>
            </View>
          </View>
          <Text style={styles.statusLine} numberOfLines={1}>
            {statusMsg}
          </Text>
        </View>

        {/* Root Directory Presets */}
        <Text style={styles.sectionTitle}>ROOT DIRECTORY</Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.chipRow}>
          {rootPresets.map(preset => {
            const active = preset.id === selectedRoot.id;
            return (
              <TouchableOpacity
                key={preset.id}
                onPress={() => setSelectedRoot(preset)}
                style={[styles.chip, active && styles.chipActive]}>
                <Text style={[styles.chipText, active && styles.chipTextActive]}>
                  {preset.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* Native Picker Filter & Flags */}
        <Text style={styles.sectionTitle}>NATIVE PICKER FILTER</Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.chipRow}>
          {FILTER_PRESETS.map(preset => {
            const active = preset.id === selectedFilter.id;
            return (
              <TouchableOpacity
                key={preset.id}
                onPress={() => setSelectedFilter(preset)}
                style={[styles.chip, active && styles.chipActive]}>
                <Text style={[styles.chipText, active && styles.chipTextActive]}>
                  {preset.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        <View style={styles.toggleRow}>
          <TouchableOpacity
            onPress={() => setHiddenFiles(v => !v)}
            style={[styles.togglePill, hiddenFiles && styles.togglePillOn]}>
            <Text style={styles.toggleText}>
              Hidden: {hiddenFiles ? 'ON' : 'OFF'}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => setFilterDirectories(v => !v)}
            style={[styles.togglePill, filterDirectories && styles.togglePillOn]}>
            <Text style={styles.toggleText}>
              Filter Dirs: {filterDirectories ? 'ON' : 'OFF'}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => setCloseMenu(v => !v)}
            style={[styles.togglePill, closeMenu && styles.togglePillOn]}>
            <Text style={styles.toggleText}>
              Close Btn: {closeMenu ? 'ON' : 'OFF'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Primary Actions */}
        <View style={styles.ctaRow}>
          <TouchableOpacity
            onPress={handleOpenPicker}
            style={styles.primaryBtn}>
            <Text style={styles.primaryBtnText}>Open Native File Picker</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => setCreateModalVisible(true)}
            style={styles.secondaryBtn}>
            <Text style={styles.secondaryBtnText}>+ File</Text>
          </TouchableOpacity>
        </View>

        {/* Selected File Inspector */}
        <FileInspectorCard
          details={selectedDetails}
          previewText={previewText}
          onDelete={handleDeleteFile}
          onClose={() => {
            setSelectedDetails(null);
            setPreviewText(null);
          }}
        />

        {/* Recent Picks */}
        {recentFiles.length > 0 ? (
          <View style={styles.listSection}>
            <Text style={styles.sectionTitle}>RECENTLY INSPECTED</Text>
            {recentFiles.map(item => {
              const badge = getFileBadge(item.extension, item.isDirectory);
              return (
                <TouchableOpacity
                  key={item.path}
                  onPress={() => inspectFilePath(item.path)}
                  style={styles.fileRow}>
                  <View style={[styles.rowBadge, {backgroundColor: badge.bg}]}>
                    <Text style={[styles.rowBadgeText, {color: badge.color}]}>
                      {badge.label}
                    </Text>
                  </View>
                  <View style={styles.rowBody}>
                    <Text style={styles.rowTitle} numberOfLines={1}>
                      {item.name}
                    </Text>
                    <Text style={styles.rowSub} numberOfLines={1}>
                      {formatBytes(item.size)} · {item.mimeType}
                    </Text>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        ) : null}

        {/* Active Directory Contents */}
        <View style={styles.listSection}>
          <View style={styles.sectionHeaderRow}>
            <Text style={styles.sectionTitle}>
              WORKSPACE ({selectedRoot.label.toUpperCase()})
            </Text>
            <TouchableOpacity onPress={() => loadDirectory(selectedRoot.path)}>
              <Text style={styles.refreshLink}>Refresh</Text>
            </TouchableOpacity>
          </View>
          {dirEntries.length === 0 ? (
            <Text style={styles.emptyText}>No items in this directory.</Text>
          ) : (
            dirEntries.map(entry => {
              const isDir = entry.isDirectory();
              const ext = entry.name.includes('.')
                ? entry.name.split('.').pop()
                : '';
              const badge = getFileBadge(ext, isDir);
              return (
                <TouchableOpacity
                  key={entry.path}
                  onPress={() => inspectFilePath(entry.path)}
                  style={styles.fileRow}>
                  <View style={[styles.rowBadge, {backgroundColor: badge.bg}]}>
                    <Text style={[styles.rowBadgeText, {color: badge.color}]}>
                      {badge.label}
                    </Text>
                  </View>
                  <View style={styles.rowBody}>
                    <Text style={styles.rowTitle} numberOfLines={1}>
                      {entry.name}
                    </Text>
                    <Text style={styles.rowSub} numberOfLines={1}>
                      {isDir ? 'Directory' : formatBytes(Number(entry.size) || 0)}
                    </Text>
                  </View>
                </TouchableOpacity>
              );
            })
          )}
        </View>
      </ScrollView>

      <CreateFileModal
        visible={createModalVisible}
        onClose={() => setCreateModalVisible(false)}
        onCreate={handleCreateFile}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#030712',
  },
  container: {
    flex: 1,
  },
  contentContainer: {
    padding: 16,
    paddingBottom: 32,
  },
  heroCard: {
    backgroundColor: '#0F172A',
    borderRadius: 14,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#1E293B',
  },
  heroTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  appTitle: {
    color: '#F8FAFC',
    fontSize: 22,
    fontWeight: '800',
  },
  appSubtitle: {
    color: '#94A3B8',
    fontSize: 12,
    marginTop: 2,
  },
  statsPill: {
    backgroundColor: '#1E293B',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  statsText: {
    color: '#38BDF8',
    fontSize: 11,
    fontWeight: '700',
  },
  statusLine: {
    color: '#64748B',
    fontSize: 11,
    marginTop: 10,
  },
  sectionTitle: {
    color: '#9CA3AF',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.8,
    marginBottom: 8,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  refreshLink: {
    color: '#38BDF8',
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 8,
  },
  chipRow: {
    marginBottom: 12,
  },
  chip: {
    backgroundColor: '#111827',
    borderWidth: 1,
    borderColor: '#1F2937',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    marginRight: 8,
  },
  chipActive: {
    backgroundColor: '#1D4ED8',
    borderColor: '#3B82F6',
  },
  chipText: {
    color: '#9CA3AF',
    fontSize: 12,
    fontWeight: '600',
  },
  chipTextActive: {
    color: '#FFFFFF',
  },
  toggleRow: {
    flexDirection: 'row',
    marginBottom: 14,
  },
  togglePill: {
    backgroundColor: '#111827',
    borderWidth: 1,
    borderColor: '#1F2937',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    marginRight: 8,
  },
  togglePillOn: {
    backgroundColor: '#064E3B',
    borderColor: '#10B981',
  },
  toggleText: {
    color: '#E5E7EB',
    fontSize: 11,
    fontWeight: '600',
  },
  ctaRow: {
    flexDirection: 'row',
    marginBottom: 18,
  },
  primaryBtn: {
    flex: 1,
    backgroundColor: '#2563EB',
    paddingVertical: 13,
    borderRadius: 12,
    alignItems: 'center',
    marginRight: 10,
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  secondaryBtn: {
    backgroundColor: '#1E293B',
    paddingHorizontal: 16,
    paddingVertical: 13,
    borderRadius: 12,
    justifyContent: 'center',
  },
  secondaryBtnText: {
    color: '#F8FAFC',
    fontSize: 14,
    fontWeight: '700',
  },
  listSection: {
    marginBottom: 16,
  },
  fileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#111827',
    borderRadius: 10,
    padding: 10,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#1F2937',
  },
  rowBadge: {
    width: 44,
    paddingVertical: 6,
    borderRadius: 8,
    alignItems: 'center',
    marginRight: 10,
  },
  rowBadgeText: {
    fontSize: 10,
    fontWeight: '800',
  },
  rowBody: {
    flex: 1,
  },
  rowTitle: {
    color: '#F3F4F6',
    fontSize: 14,
    fontWeight: '600',
  },
  rowSub: {
    color: '#6B7280',
    fontSize: 11,
    marginTop: 2,
  },
  emptyText: {
    color: '#6B7280',
    fontSize: 13,
    fontStyle: 'italic',
  },
});
