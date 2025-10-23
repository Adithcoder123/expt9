import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useRef, useState } from 'react';
import {
    Alert,
    FlatList,
    Keyboard,
    Pressable,
    SafeAreaView,
    StyleSheet,
    Text,
    TextInput,
    View,
    Platform,
} from 'react-native';
import * as SQLite from 'expo-sqlite';
const db = SQLite.openDatabaseSync('todolist.db');
// const db = SQLite.openDatabasesync('todolist.db');
// const db = SQLite.openDatabaseSync(
//   { name: 'mydb.db', location: 'default' },
//   () => console.log('Database opened'),
//   error => console.log('Error: ', error)
// );


export default function App() {
    const [tasks, setTasks] = useState([]);
    const [inputText, setInputText] = useState('');
    const [editingId, setEditingId] = useState(null);
    const inputRef = useRef(null);

    const isEditing = editingId !== null;

useEffect(() => {
        async function setupDatabase() {
            if (Platform.OS === 'web') return;
            // Wait for the table to be created
            await db.runAsync(
                'CREATE TABLE IF NOT EXISTS tasks (id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT NOT NULL, completed INTEGER NOT NULL DEFAULT 0);'
            );
            // Now load the tasks
            loadTasks();
        }

        setupDatabase();
    }, []); // Use an empty array to run only once on mount

const loadTasks = async () => {
    if (Platform.OS === 'web') return;
    try {
        const allRows = await db.getAllAsync(
            'SELECT id, title, completed FROM tasks ORDER BY id DESC'
        );
        const list = allRows.map(r => ({
            id: String(r.id),
            title: r.title,
            completed: r.completed === 1,
        }));
        setTasks(list);
    } catch (error) {
        console.error('Failed to load tasks:', error);
    }
};

const handleAddOrUpdate = async () => {
    const trimmed = inputText.trim();
    if (!trimmed) return;

    if (Platform.OS === 'web') {
        Alert.alert('SQLite not supported on web');
        return;
    }

    try {
        if (isEditing) {
            await db.runAsync('UPDATE tasks SET title = ? WHERE id = ?', [trimmed, Number(editingId)]);
            setEditingId(null);
        } else {
            await db.runAsync('INSERT INTO tasks (title, completed) VALUES (?, 0)', [trimmed]);
        }
        setInputText('');
        loadTasks(); // Reload tasks after update/insert
    } catch (error) {
        console.error('Failed to add/update task:', error);
    }
};
const handleDelete = async (id) => {
    try {
        await db.runAsync('DELETE FROM tasks WHERE id = ?', [Number(id)]);
        loadTasks(); // Reload tasks after delete
    } catch (error) {
        console.error('Failed to delete task:', error);
    }
};
const handleEdit = (task) => {
    setEditingId(task.id);
    setInputText(task.title);
    requestAnimationFrame(() => {
        inputRef.current?.focus();
    });
};

const toggleComplete = async (id) => {
    const task = tasks.find((t) => t.id === id);
    const nextCompletedState = task ? (task.completed ? 0 : 1) : 0;

    try {
        await db.runAsync('UPDATE tasks SET completed = ? WHERE id = ?', [nextCompletedState, Number(id)]);
        loadTasks(); // Reload tasks after toggle
    } catch (error) {
        console.error('Failed to toggle task:', error);
    }
};

const renderItem = ({ item }) => (
    <View style={styles.itemRow}>
        <Pressable
            onPress={() => toggleComplete(item.id)}
            style={[styles.checkbox, item.completed && styles.checkboxChecked]}
        />
        <Text style={[styles.itemText, item.completed && styles.itemTextDone]}>
            {item.title}
        </Text>
        <View style={styles.rowActions}>
            <Pressable onPress={() => handleEdit(item)} style={styles.actionBtn}>
                <Text style={styles.actionText}>Edit</Text>
            </Pressable>
            <Pressable onPress={() => handleDelete(item.id)} style={styles.actionBtnDanger}>
                <Text style={styles.actionText}>Delete</Text>
            </Pressable>
        </View>
    </View>
);

const emptyList = (
    <View style={styles.emptyWrap}>
        <Text style={styles.emptyText}>No tasks yet. Add your first task!</Text>
    </View>
);

return (
    <SafeAreaView style={styles.container}>
        <View style={styles.header}>
            <Text style={styles.title}>To-Do List</Text>
        </View>

        <View style={styles.inputRow}>
            <TextInput
                ref={inputRef}
                value={inputText}
                onChangeText={setInputText}
                placeholder={isEditing ? 'Update task…' : 'Add a new task…'}
                returnKeyType="done"
                onSubmitEditing={handleAddOrUpdate}
                style={styles.input}
            />
            <Pressable onPress={handleAddOrUpdate} style={styles.primaryBtn}>
                <Text style={styles.primaryBtnText}>{isEditing ? 'Update' : 'Add'}</Text>
            </Pressable>
        </View>

        <FlatList
            data={tasks}
            keyExtractor={(item) => item.id}
            renderItem={renderItem}
            ItemSeparatorComponent={() => <View style={styles.separator} />}
            ListEmptyComponent={emptyList}
            contentContainerStyle={tasks.length === 0 ? { flex: 1 } : undefined}
        />

        <StatusBar style="auto" />
    </SafeAreaView>
);
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#0b0f14' },
    header: {
        paddingHorizontal: 16,
        paddingVertical: 12,
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: '#22303c',
    },
    title: { color: '#e6edf3', fontSize: 20, fontWeight: '700' },
    inputRow: { flexDirection: 'row', alignItems: 'center', padding: 16, gap: 8 },
    input: {
        flex: 1,
        backgroundColor: '#111827',
        color: '#e6edf3',
        paddingHorizontal: 12,
        paddingVertical: 10,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: '#22303c',
    },
    primaryBtn: {
        backgroundColor: '#2563eb',
        paddingHorizontal: 14,
        paddingVertical: 12,
        borderRadius: 8,
    },
    primaryBtnText: { color: '#fff', fontWeight: '700' },
    separator: { height: 1, backgroundColor: '#22303c', marginLeft: 16 },
    itemRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 16,
        paddingVertical: 12,
        gap: 12,
    },
    checkbox: {
        width: 22,
        height: 22,
        borderRadius: 6,
        borderWidth: 2,
        borderColor: '#64748b',
    },
    checkboxChecked: { backgroundColor: '#22c55e', borderColor: '#22c55e' },
    itemText: { flex: 1, color: '#e6edf3', fontSize: 16 },
    itemTextDone: { textDecorationLine: 'line-through', color: '#9fb3c8' },
    rowActions: { flexDirection: 'row', gap: 8 },
    actionBtn: {
        backgroundColor: '#334155',
        paddingHorizontal: 10,
        paddingVertical: 8,
        borderRadius: 8,
    },
    actionBtnDanger: {
        backgroundColor: '#b91c1c',
        paddingHorizontal: 10,
        paddingVertical: 8,
        borderRadius: 8,
    },
    actionText: { color: '#e6edf3', fontWeight: '700' },
    emptyWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
    emptyText: { color: '#9fb3c8' },
});
