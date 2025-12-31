import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { supabase } from '../services/supabaseClient';
import { getCurrentUser } from '../services/customAuth';
import { RootStackParamList, Note } from '../types';

type AddEditNoteScreenNavigationProp = NativeStackNavigationProp<
  RootStackParamList,
  'AddEditNote'
>;

type AddEditNoteScreenRouteProp = RouteProp<RootStackParamList, 'AddEditNote'>;

export default function AddEditNoteScreen() {
  const navigation = useNavigation<AddEditNoteScreenNavigationProp>();
  const route = useRoute<AddEditNoteScreenRouteProp>();
  const noteId = route.params?.noteId;

  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(false);

  useEffect(() => {
    if (noteId) {
      fetchNote();
    }
  }, [noteId]);

  const fetchNote = async () => {
    setFetching(true);
    try {
      const { data, error } = await supabase
        .from('notes')
        .select('*')
        .eq('id', noteId)
        .single();

      if (error) {
        let errorMessage = error.message;
        if (error.message.includes('relation') && error.message.includes('does not exist')) {
          errorMessage = 'Notes table not found. Please run the SQL setup in Supabase (see supabase_setup.sql file or README.md)';
        }
        Alert.alert('Error', errorMessage);
        console.error('Fetch note error:', error);
        navigation.goBack();
      } else {
        setTitle(data.title || '');
        setContent(data.content || '');
      }
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to fetch note');
      navigation.goBack();
    } finally {
      setFetching(false);
    }
  };

  const handleSave = async () => {
    if (!title.trim()) {
      Alert.alert('Error', 'Please enter a title');
      return;
    }

    setLoading(true);
    try {
      const user = await getCurrentUser();

      if (!user) {
        Alert.alert('Error', 'User not authenticated');
        return;
      }

      if (noteId) {
   
        const { error } = await supabase
          .from('notes')
          .update({
            title: title.trim(),
            content: content.trim(),
            updated_at: new Date().toISOString(),
          })
          .eq('id', noteId);

        if (error) {
          let errorMessage = error.message;
          if (error.message.includes('relation') && error.message.includes('does not exist')) {
            errorMessage = 'Notes table not found. Please run the SQL setup in Supabase (see supabase_setup.sql file or README.md)';
          } else if (error.message.includes('schema cache') || error.message.includes('Could not find the table')) {
            errorMessage = 'Notes table not found in Supabase. Please:\n1. Go to Supabase Dashboard > SQL Editor\n2. Run the SQL from supabase_setup.sql\n3. Wait a few seconds for the schema to refresh';
          }
          Alert.alert('Error', errorMessage);
          console.error('Update note error:', error);
        } else {
          navigation.goBack();
        }
      } else {
        const { error } = await supabase.from('notes').insert({
          title: title.trim(),
          content: content.trim(),
          user_id: user.id,
        });

        if (error) {
          let errorMessage = error.message;
          if (error.message.includes('relation') && error.message.includes('does not exist')) {
            errorMessage = 'Notes table not found. Please run the SQL setup in Supabase (see supabase_setup.sql file or README.md)';
          } else if (error.message.includes('schema cache') || error.message.includes('Could not find the table')) {
            errorMessage = 'Notes table not found in Supabase. Please:\n1. Go to Supabase Dashboard > SQL Editor\n2. Run the SQL from supabase_setup.sql\n3. Wait a few seconds for the schema to refresh';
          }
          Alert.alert('Error', errorMessage);
          console.error('Create note error:', error);
        } else {
          navigation.goBack();
        }
      }
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to save note');
    } finally {
      setLoading(false);
    }
  };

  if (fetching) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#007AFF" />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.cancelButton}>
          <Text style={styles.cancelText}>Cancel</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>
          {noteId ? 'Edit Note' : 'New Note'}
        </Text>
        <TouchableOpacity
          onPress={handleSave}
          style={styles.saveButton}
          disabled={loading}>
          {loading ? (
            <ActivityIndicator color="#007AFF" size="small" />
          ) : (
            <Text style={styles.saveText}>Save</Text>
          )}
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.content} keyboardShouldPersistTaps="handled">
        <TextInput
          style={styles.titleInput}
          placeholder="Title"
          placeholderTextColor="#999"
          value={title}
          onChangeText={setTitle}
          autoFocus={!noteId}
          editable={!loading}
        />

        <TextInput
          style={styles.contentInput}
          placeholder="Start writing..."
          placeholderTextColor="#999"
          value={content}
          onChangeText={setContent}
          multiline
          textAlignVertical="top"
          editable={!loading}
        />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    paddingTop: 60,
    borderBottomWidth: 1,
    borderBottomColor: '#ddd',
    backgroundColor: '#fff',
  },
  cancelButton: {
    padding: 8,
  },
  cancelText: {
    color: '#007AFF',
    fontSize: 16,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
  },
  saveButton: {
    padding: 8,
    minWidth: 60,
    alignItems: 'flex-end',
  },
  saveText: {
    color: '#007AFF',
    fontSize: 16,
    fontWeight: '600',
  },
  content: {
    flex: 1,
    padding: 16,
  },
  titleInput: {
    fontSize: 24,
    fontWeight: '600',
    color: '#333',
    marginBottom: 16,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  contentInput: {
    fontSize: 16,
    color: '#333',
    lineHeight: 24,
    minHeight: 200,
  },
});



