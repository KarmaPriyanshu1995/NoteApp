export interface Note {
  id: string;
  title: string;
  content: string;
  created_at: string;
  updated_at: string;
  user_id: string;
}

export type RootStackParamList = {
  Login: undefined;
  Signup: undefined;
  NotesList: undefined;
  AddEditNote: { noteId?: string };
};



