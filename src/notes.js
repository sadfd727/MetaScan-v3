import { currentUser } from './auth.js';
import { showNotification } from './notifications.js';

export function loadNotes() {
    if (!currentUser) return;

    var notes = JSON.parse(localStorage.getItem('metascanNotes_' + currentUser.username)) || [];
    var notesContainer = document.getElementById('notesContainer');
    if (!notesContainer) return;

    if (notes.length === 0) {
        notesContainer.innerHTML = '<p style="text-align: center; color: #666; padding: 40px; grid-column: 1 / -1;">No notes yet. Click the add button to create one.</p>';
        return;
    }

    var html = '';
    notes.forEach(function(note) {
        var date = new Date(note.createdAt).toLocaleString();
        html +=
            '<div style="background: #f8f9fa; border: 1px solid #e0e6ed; border-radius: 10px; padding: 15px; box-shadow: 0 2px 10px rgba(0,0,0,0.05);">' +
                '<div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 10px;">' +
                    '<h4 style="color: #1a2980; margin: 0; font-size: 1rem;">' + note.title + '</h4>' +
                    '<div style="display: flex; gap: 5px;">' +
                        '<button onclick="editNote(' + note.id + ')" style="background: #f0f4ff; border: 1px solid #e0e6ed; border-radius: 5px; padding: 5px 10px; cursor: pointer; font-size: 0.8rem;">Edit</button>' +
                        '<button onclick="deleteNote(' + note.id + ')" style="background: #fee; border: 1px solid #f5c6cb; border-radius: 5px; padding: 5px 10px; cursor: pointer; font-size: 0.8rem;">Delete</button>' +
                    '</div>' +
                '</div>' +
                '<div style="font-size: 0.9rem; color: #666; margin-bottom: 10px; line-height: 1.4;">' + note.content + '</div>' +
                '<div style="font-size: 0.8rem; color: #999; text-align: right;">' + date + '</div>' +
            '</div>';
    });

    notesContainer.innerHTML = html;
}

export function addNote() {
    if (!currentUser) return;

    var titleEl = document.getElementById('noteTitle');
    var contentEl = document.getElementById('noteContent');
    if (!titleEl || !contentEl) return;

    var title = titleEl.value.trim();
    var content = contentEl.value.trim();

    if (!title) {
        showNotification('Please enter a title', 'error');
        return;
    }

    var notes = JSON.parse(localStorage.getItem('metascanNotes_' + currentUser.username)) || [];
    notes.unshift({
        id: Date.now(),
        title: title,
        content: content,
        createdAt: new Date().toISOString()
    });

    localStorage.setItem('metascanNotes_' + currentUser.username, JSON.stringify(notes));
    titleEl.value = '';
    contentEl.value = '';
    loadNotes();
    showNotification('Note added');
}

export function deleteNote(id) {
    if (!currentUser) return;

    var notes = JSON.parse(localStorage.getItem('metascanNotes_' + currentUser.username)) || [];
    var updated = notes.filter(function(note) { return note.id !== id; });
    localStorage.setItem('metascanNotes_' + currentUser.username, JSON.stringify(updated));

    loadNotes();
    showNotification('Note deleted');
}

var editingNoteId = null;

export function editNote(id) {
    if (!currentUser) return;

    var notes = JSON.parse(localStorage.getItem('metascanNotes_' + currentUser.username)) || [];
    var note = notes.find(function(n) { return n.id === id; });
    if (!note) return;

    var titleEl = document.getElementById('noteTitle');
    var contentEl = document.getElementById('noteContent');
    var addBtn = document.querySelector('#noteTitle + button');

    if (titleEl && contentEl) {
        titleEl.value = note.title;
        contentEl.value = note.content;
        editingNoteId = id;
        if (addBtn) {
            addBtn.textContent = 'Update';
            addBtn.onclick = saveEditNote;
        }
    }
}

function saveEditNote() {
    if (!currentUser || !editingNoteId) return;

    var titleEl = document.getElementById('noteTitle');
    var contentEl = document.getElementById('noteContent');
    if (!titleEl || !contentEl) return;

    var title = titleEl.value.trim();
    var content = contentEl.value.trim();

    if (!title) {
        showNotification('Please enter a title', 'error');
        return;
    }

    var notes = JSON.parse(localStorage.getItem('metascanNotes_' + currentUser.username)) || [];
    var note = notes.find(function(n) { return n.id === editingNoteId; });
    if (note) {
        note.title = title;
        note.content = content;
    }

    localStorage.setItem('metascanNotes_' + currentUser.username, JSON.stringify(notes));
    titleEl.value = '';
    contentEl.value = '';
    editingNoteId = null;
    loadNotes();

    var addBtn = document.querySelector('#noteTitle + button');
    if (addBtn) {
        addBtn.textContent = 'Add Note';
        addBtn.onclick = addNote;
    }
    showNotification('Note updated');
}