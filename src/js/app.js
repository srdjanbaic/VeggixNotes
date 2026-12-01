const notes = [];
let activeNoteId = null;
let currentFilter = 'all';
let currentCategory = null;
let editingCategory = null;
let categoryContextTarget = null;

const titleInput = document.getElementById('note-title');
const contentInput = document.getElementById('note-content');
const searchInput = document.getElementById('search');
const emptyState = document.getElementById('empty-state');
const editorContent = document.querySelector('.editor-content');
const noteDate = document.getElementById('note-date');
const saveStatus = document.getElementById('save-status');
const noteCount = document.getElementById('note-count');
const favoriteCount = document.getElementById('favorite-count');
const trashCount = document.getElementById('trash-count');
const wordCount = document.getElementById('word-count');
const breadcrumb = document.getElementById('breadcrumb');
const favoriteButton = document.getElementById('favorite');
const notesList = document.getElementById('notes-list');
const categorySelect = document.getElementById('note-category');
const contextMenu = document.getElementById('note-context-menu');

function loadNotes() {
    try {
        const saved = JSON.parse(localStorage.getItem('veggixNotes') || '[]');
        notes.splice(0, notes.length, ...saved);
    } catch {
        notes.splice(0, notes.length);
    }
}

function getCategories() {
    try {
        const value = JSON.parse(localStorage.getItem('veggixCategories') || '[]');
        return Array.isArray(value) ? value : [];
    } catch {
        return [];
    }
}

function saveNotes() {
    localStorage.setItem('veggixNotes', JSON.stringify(notes));
    saveStatus.textContent = 'Saved locally';
    updateCounts();
    renderNotes();
}

function getActiveNote() {
    return notes.find(note => note.id === activeNoteId);
}
async function exportActiveNote(format) {
    const note = getActiveNote();

    if (!note) {
        alert('Please select a note first.');
        return;
    }

    try {
        const result = await window.veggixNotes.exportNote({
            format: format,
            title: titleInput.value.trim() || 'Untitled note',
            content: contentInput.value
        });

        if (result.canceled) {
            return;
        }

        if (result.success) {
            alert(`Note exported successfully:\n${result.filePath}`);
        }
    } catch (error) {
        console.error('Export error:', error);
        alert('An error occurred while exporting the note.');
    }
}

function formatDate(date) {
    return new Date(date).toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric'
    });
}

function updateCounts() {
    noteCount.textContent = notes.filter(n => !n.trash).length;
    favoriteCount.textContent = notes.filter(n => n.favorite && !n.trash).length;
    trashCount.textContent = notes.filter(n => n.trash).length;
}

function setFilter(filter) {
    currentFilter = filter;
    currentCategory = null;
    activeNoteId = null;

    document.querySelectorAll('.nav-item').forEach(button => {
        button.classList.toggle('active', button.dataset.filter === filter);
    });

    breadcrumb.textContent =
        filter === 'favorites' ? 'Favorites' :
        filter === 'trash' ? 'Trash' : 'All notes';

    renderEditor();
    renderNotes();
}

function newNote() {
    if (currentFilter === 'trash') setFilter('all');

    const note = {
        id: Date.now().toString() + Math.random().toString(16).slice(2),
        title: '',
        content: '',
        favorite: false,
        trash: false,
        category: null,
        created: Date.now(),
        updated: Date.now()
    };

    notes.unshift(note);
    activeNoteId = note.id;
    currentFilter = 'all';
    currentCategory = null;

    document.querySelectorAll('.nav-item').forEach(button => {
        button.classList.toggle('active', button.dataset.filter === 'all');
    });

    breadcrumb.textContent = 'All notes';
    saveNotes();
    renderEditor();
    renderNotes();
    titleInput.focus();
}

function renderEditor() {
    const note = getActiveNote();

    if (!note) {
        editorContent.style.display = 'none';
        emptyState.classList.remove('hidden');
        favoriteButton.textContent = '☆';
        noteDate.textContent = 'No note selected';
        wordCount.textContent = '0 words';
        return;
    }

    editorContent.style.display = 'flex';
    emptyState.classList.add('hidden');

    titleInput.value = note.title || '';
    contentInput.value = note.content || '';

    titleInput.disabled = !!note.trash;
    contentInput.disabled = !!note.trash;
    categorySelect.disabled = !!note.trash;

    noteDate.textContent = 'Created ' + formatDate(note.created);
    favoriteButton.textContent = note.favorite ? '★' : '☆';

    renderCategorySelect();
    categorySelect.value = note.category || '';

    updateWordCount();
}

function updateWordCount() {
    const text = contentInput.value.trim();
    const count = text ? text.split(/\s+/).length : 0;
    wordCount.textContent = `${count} words`;
}

function getFilteredNotes() {
    const query = searchInput.value.toLowerCase().trim();

    return notes.filter(note => {
        const matchesSearch =
            (note.title || '').toLowerCase().includes(query) ||
            (note.content || '').toLowerCase().includes(query);

        let matchesFilter;

        if (currentCategory !== null) {
            matchesFilter = !note.trash && note.category === currentCategory;
        } else if (currentFilter === 'favorites') {
            matchesFilter = note.favorite && !note.trash;
        } else if (currentFilter === 'trash') {
            matchesFilter = note.trash;
        } else {
            matchesFilter = !note.trash;
        }

        return matchesSearch && matchesFilter;
    });
}

function renderNotes() {
    const filtered = getFilteredNotes()
        .sort((a, b) => (b.updated || 0) - (a.updated || 0));

    notesList.innerHTML = '';

    if (filtered.length === 0) {
        const empty = document.createElement('div');
        empty.className = 'notes-empty';
        empty.textContent = searchInput.value
            ? 'No matching notes'
            : currentFilter === 'trash'
                ? 'Trash is empty'
                : 'No notes yet';
        notesList.appendChild(empty);
        return;
    }

    filtered.forEach(note => {
        const item = document.createElement('button');
        item.type = 'button';
        item.className = 'note-list-item';
        item.dataset.id = note.id;

        if (note.id === activeNoteId) item.classList.add('selected');
        if (note.favorite) item.classList.add('is-favorite');
        if (note.trash) item.classList.add('is-trash');

        const title = document.createElement('div');
        title.className = 'note-list-title';
        title.textContent = note.title.trim() || 'Untitled note';

        const preview = document.createElement('div');
        preview.className = 'note-list-preview';
        preview.textContent = note.content.trim() || 'No content';

        const date = document.createElement('div');
        date.className = 'note-list-date';
        date.textContent = formatDate(note.updated || note.created);

        item.append(title, preview, date);

        if (note.category) {
            const category = document.createElement('div');
            category.className = 'note-list-date';
            category.textContent = '● ' + note.category;
            item.appendChild(category);
        }

        notesList.appendChild(item);
    });
}

function updateNote() {
    const note = getActiveNote();
    if (!note || note.trash) return;

    note.title = titleInput.value;
    note.content = contentInput.value;
    note.updated = Date.now();

    updateWordCount();
    saveNotes();
}

function toggleFavorite() {
    const note = getActiveNote();
    if (!note || note.trash) return;

    note.favorite = !note.favorite;
    favoriteButton.textContent = note.favorite ? '★' : '☆';
    saveNotes();
}

function moveToTrash() {
    const note = getActiveNote();
    if (!note || note.trash) return;

    note.trash = true;
    note.updated = Date.now();
    activeNoteId = null;

    saveNotes();
    renderEditor();
}

function restoreNote() {
    const note = getActiveNote();
    if (!note || !note.trash) return;

    note.trash = false;
    note.updated = Date.now();

    setFilter('all');
    activeNoteId = note.id;
    saveNotes();
    renderEditor();
    renderNotes();
}

function permanentlyDeleteNote() {
    const note = getActiveNote();
    if (!note || !note.trash) return;

    if (!confirm('Permanently delete this note?')) return;

    const index = notes.findIndex(n => n.id === note.id);
    if (index !== -1) notes.splice(index, 1);

    activeNoteId = null;
    saveNotes();
    renderEditor();
}

function deleteNote() {
    const note = getActiveNote();
    if (!note) return;

    if (note.trash) {
        permanentlyDeleteNote();
    } else {
        moveToTrash();
    }
}


function addCategory() {
    editingCategory = null;

    const modal = document.getElementById('category-modal');
    const input = document.getElementById('category-name');

    document.querySelector('#category-modal h3').textContent = 'New Category';
    document.getElementById('save-category').textContent = 'Create';

    input.value = '';
    modal.classList.add('visible');
    input.focus();
}

function renameCategory(category) {
    editingCategory = category;

    const modal = document.getElementById('category-modal');
    const input = document.getElementById('category-name');

    document.querySelector('#category-modal h3').textContent = 'Rename Category';
    document.getElementById('save-category').textContent = 'Rename';

    input.value = category;
    modal.classList.add('visible');
    input.focus();
    input.select();
}

function closeCategoryModal() {
    document.getElementById('category-modal').classList.remove('visible');
    editingCategory = null;
}

function saveNewCategory() {
    const input = document.getElementById('category-name');
    const cleanName = input.value.trim();

    if (!cleanName) {
        input.focus();
        return;
    }

    const categories = getCategories();

    const duplicate = categories.some(c =>
        c.toLowerCase() === cleanName.toLowerCase() &&
        c !== editingCategory
    );

    if (duplicate) {
        alert('This category already exists.');
        input.focus();
        return;
    }

    if (editingCategory !== null) {
        const oldName = editingCategory;
        const index = categories.indexOf(oldName);

        if (index === -1) return;

        categories[index] = cleanName;

        notes.forEach(note => {
            if (note.category === oldName) {
                note.category = cleanName;
            }
        });

        if (currentCategory === oldName) {
            currentCategory = cleanName;
            breadcrumb.textContent = cleanName;
        }
    } else {
        categories.push(cleanName);
    }

    localStorage.setItem('veggixCategories', JSON.stringify(categories));

    saveNotes();
    renderCategories();
    renderCategorySelect();

    if (getActiveNote()) {
        categorySelect.value = getActiveNote().category || '';
    }

    closeCategoryModal();
    renderNotes();
}

function deleteCategory(category) {
    if (!confirm('Delete category "' + category + '"? Notes will be kept without a category.')) {
        return;
    }

    const categories = getCategories().filter(c => c !== category);

    localStorage.setItem('veggixCategories', JSON.stringify(categories));

    notes.forEach(note => {
        if (note.category === category) {
            note.category = '';
        }
    });

    if (currentCategory === category) {
        currentCategory = null;
        currentFilter = 'all';
        activeNoteId = null;
        breadcrumb.textContent = 'All notes';
        renderEditor();
    }

    saveNotes();
    renderCategories();
    renderCategorySelect();

    if (getActiveNote()) {
        categorySelect.value = getActiveNote().category || '';
    }

    renderNotes();
}

function renderCategories() {
    const container = document.getElementById('category-list');
    container.innerHTML = '';

    getCategories().forEach(category => {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'category-item';

        const dot = document.createElement('span');
        dot.className = 'category-dot';

        const label = document.createElement('span');
        label.textContent = category;

        button.append(dot, label);

        button.addEventListener('click', () => {
            currentCategory = category;
            currentFilter = 'all';
            activeNoteId = null;

            document.querySelectorAll('.nav-item').forEach(b => b.classList.remove('active'));
            breadcrumb.textContent = category;

            renderEditor();
            renderNotes();
        });

        button.addEventListener('contextmenu', event => {
            event.preventDefault();

            categoryContextTarget = category;

            const menu = document.getElementById('category-context-menu');
            menu.style.left = event.clientX + 'px';
            menu.style.top = event.clientY + 'px';
            menu.classList.add('visible');
        });

        container.appendChild(button);
    });
}

function hideCategoryContextMenu() {
    document.getElementById('category-context-menu').classList.remove('visible');
    categoryContextTarget = null;
}

function renderCategorySelect() {
    const selected = categorySelect.value;
    categorySelect.innerHTML = '';

    const none = document.createElement('option');
    none.value = '';
    none.textContent = 'No category';
    categorySelect.appendChild(none);

    getCategories().forEach(category => {
        const option = document.createElement('option');
        option.value = category;
        option.textContent = category;
        categorySelect.appendChild(option);
    });

    categorySelect.value = selected;
}

function assignCategory() {
    const note = getActiveNote();
    if (!note || note.trash) return;

    note.category = categorySelect.value || null;
    note.updated = Date.now();

    saveNotes();
}

function showContextMenu(x, y, note) {
    activeNoteId = note.id;
    renderEditor();
    renderNotes();

    const isTrash = !!note.trash;

    contextMenu.querySelector('[data-action="favorite"]').style.display =
        isTrash ? 'none' : 'block';

    contextMenu.querySelector('[data-action="trash"]').style.display =
        isTrash ? 'none' : 'block';

    contextMenu.querySelector('[data-action="restore"]').style.display =
        isTrash ? 'block' : 'none';

    contextMenu.querySelector('[data-action="delete"]').style.display =
        isTrash ? 'block' : 'none';

    contextMenu.classList.add('visible');

    const rect = contextMenu.getBoundingClientRect();
    contextMenu.style.left = Math.max(5, Math.min(x, window.innerWidth - rect.width - 5)) + 'px';
    contextMenu.style.top = Math.max(5, Math.min(y, window.innerHeight - rect.height - 5)) + 'px';
}

function hideContextMenu() {
    contextMenu.classList.remove('visible');
}

notesList.addEventListener('click', event => {
    const item = event.target.closest('.note-list-item');
    if (!item) return;

    const note = notes.find(n => n.id === item.dataset.id);
    if (!note) return;

    activeNoteId = note.id;
    renderEditor();
    renderNotes();
});

notesList.addEventListener('contextmenu', event => {
    const item = event.target.closest('.note-list-item');
    if (!item) return;

    event.preventDefault();

    const note = notes.find(n => n.id === item.dataset.id);
    if (!note) return;

    showContextMenu(event.clientX, event.clientY, note);
});

contextMenu.addEventListener('click', event => {
    const button = event.target.closest('button[data-action]');
    if (!button) return;

    const action = button.dataset.action;

    if (action === 'favorite') toggleFavorite();
    if (action === 'trash') moveToTrash();
    if (action === 'restore') restoreNote();
    if (action === 'delete') permanentlyDeleteNote();

    hideContextMenu();
});

document.addEventListener('click', event => {
    if (!contextMenu.contains(event.target)) hideContextMenu();
});

document.addEventListener('keydown', event => {
    if (event.key === 'Escape') hideContextMenu();
});

document.getElementById('new-note').addEventListener('click', newNote);
document.getElementById('empty-new-note').addEventListener('click', newNote);
document.getElementById('add-category').addEventListener('click', addCategory);

document.getElementById('category-context-menu').addEventListener('click', event => {
    const action = event.target.dataset.categoryAction;
    const category = categoryContextTarget;

    hideCategoryContextMenu();

    if (!category) return;

    if (action === 'rename') renameCategory(category);
    if (action === 'delete') deleteCategory(category);
});

document.addEventListener('click', event => {
    const menu = document.getElementById('category-context-menu');
    if (!menu.contains(event.target)) hideCategoryContextMenu();
});

document.addEventListener('keydown', event => {
    if (event.key === 'Escape') hideCategoryContextMenu();
});

document.getElementById('cancel-category').addEventListener('click', closeCategoryModal);
document.getElementById('save-category').addEventListener('click', saveNewCategory);

document.getElementById('category-name').addEventListener('keydown', event => {
    if (event.key === 'Enter') saveNewCategory();
    if (event.key === 'Escape') closeCategoryModal();
});


titleInput.addEventListener('input', updateNote);
contentInput.addEventListener('input', updateNote);
searchInput.addEventListener('input', renderNotes);

categorySelect.addEventListener('change', assignCategory);

favoriteButton.addEventListener('click', toggleFavorite);
document.getElementById('delete-note').addEventListener('click', deleteNote);
document.getElementById('export-txt').addEventListener('click', () => {
    exportActiveNote('txt');
});

document.getElementById('export-pdf').addEventListener('click', () => {
    exportActiveNote('pdf');
});

document.querySelectorAll('.nav-item').forEach(button => {
    button.addEventListener('click', () => setFilter(button.dataset.filter));
});

document.getElementById('minimize').addEventListener('click', () => {
    window.veggixNotes.minimize();
});

document.getElementById('maximize').addEventListener('click', () => {
    window.veggixNotes.maximize();
});

document.getElementById('close').addEventListener('click', () => {
    window.veggixNotes.close();
});

loadNotes();
renderCategories();
renderCategorySelect();
updateCounts();
renderNotes();
renderEditor();

console.log('Veggix Notes initialized');
