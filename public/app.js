const $ = (id) => document.getElementById(id);
const state = { token: localStorage.getItem('ink_token') || '', user: null, posts: [], currentPost: null, authMode: 'login' };
const api = async (url, options = {}) => {
  const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
  if (state.token) headers.Authorization = `Bearer ${state.token}`;
  const response = await fetch(`/api${url}`, { ...options, headers });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || 'Something went wrong.');
  return data;
};
const escapeHTML = (value = '') => String(value).replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
const dateLabel = value => new Date(value).toLocaleDateString('en-IN', { day:'numeric', month:'short', year:'numeric' });
function toast(message) { const el = $('toast'); el.textContent = message; el.classList.add('show'); clearTimeout(toast.timer); toast.timer = setTimeout(() => el.classList.remove('show'), 2600); }
function setMessage(id, message) { $(id).textContent = message || ''; }
function setUser(user) { state.user = user; $('userLabel').textContent = user ? `Hi, ${user.name}` : 'Welcome, reader'; $('authButton').textContent = user ? 'Sign out' : 'Sign in'; $('writePrompt').classList.toggle('hidden', !!user); $('postForm').classList.toggle('hidden', !user); }
async function refreshUser() { if (!state.token) return setUser(null); try { const data = await api('/auth/me'); setUser(data.user); } catch { state.token = ''; localStorage.removeItem('ink_token'); setUser(null); } }
async function loadPosts() {
  const search = encodeURIComponent($('searchInput').value.trim()); const category = encodeURIComponent($('categoryFilter').value);
  $('postGrid').innerHTML = '<div class="empty-state">Finding stories...</div>';
  try { state.posts = await api(`/posts?search=${search}&category=${category}`); renderPosts(); }
  catch (err) { $('postGrid').innerHTML = `<div class="empty-state">${escapeHTML(err.message)} — check your server and database connection.</div>`; }
}
function renderPosts() {
  if (!state.posts.length) { $('postGrid').innerHTML = '<div class="empty-state">No stories found. Try another search or be the first to publish one.</div>'; return; }
  $('postGrid').innerHTML = state.posts.map((p, i) => `<article class="post-card" data-post="${p._id}"><div class="card-art"></div><div class="card-body"><span class="card-category">${escapeHTML(p.category || 'General')} · STORY ${String(i+1).padStart(2,'0')}</span><h3>${escapeHTML(p.title)}</h3><p class="card-excerpt">${escapeHTML(p.excerpt || p.content.slice(0,115) + '…')}</p><div class="card-footer"><span>By ${escapeHTML(p.authorName)} · ${dateLabel(p.createdAt)}</span><span class="read-more">Read ↗</span></div></div></article>`).join('');
  document.querySelectorAll('[data-post]').forEach(card => card.addEventListener('click', () => openPost(card.dataset.post)));
}
function openAuth(mode = 'login') { state.authMode = mode; $('authModal').classList.remove('hidden'); $('authTitle').textContent = mode === 'login' ? 'Welcome back.' : 'Create your account.'; $('loginTab').classList.toggle('active', mode === 'login'); $('registerTab').classList.toggle('active', mode === 'register'); $('nameField').classList.toggle('hidden', mode === 'login'); $('authName').required = mode === 'register'; $('authPassword').autocomplete = mode === 'login' ? 'current-password' : 'new-password'; $('authSubmit').textContent = mode === 'login' ? 'Sign in' : 'Create account'; setMessage('authMessage',''); }
function closeModal(name) { $(`${name}Modal`).classList.add('hidden'); }
async function openPost(id) {
  try {
    const post = await api(`/posts/${id}`); state.currentPost = post;
    $('detailMeta').textContent = `${post.category || 'GENERAL'}  /  BY ${post.authorName.toUpperCase()}  /  ${dateLabel(post.createdAt)}`;
    $('detailTitle').textContent = post.title; $('detailExcerpt').textContent = post.excerpt || '';
    $('detailContent').textContent = post.content;
    const own = state.user && String(post.author) === String(state.user.id);
    $('detailActions').innerHTML = own ? '<button class="small-button" id="editPostButton">Edit story</button><button class="small-button" id="deletePostButton">Delete story</button>' : '';
    if (own) { $('editPostButton').onclick = () => editPost(post); $('deletePostButton').onclick = () => deletePost(post._id); }
    renderComments(post.comments || []); $('postModal').classList.remove('hidden'); setMessage('commentMessage','');
  } catch (err) { toast(err.message); }
}
function renderComments(comments) {
  $('commentCount').textContent = comments.length;
  $('commentList').innerHTML = comments.length ? comments.map(c => `<div class="comment-item"><div class="comment-head"><span>${escapeHTML(c.authorName)}</span><span class="comment-date">${dateLabel(c.createdAt)} ${state.user && (String(c.author) === String(state.user.id) || String(state.currentPost.author) === String(state.user.id)) ? `<button class="small-button" data-delete-comment="${c._id}">Delete</button>` : ''}</span></div><p>${escapeHTML(c.text)}</p></div>`).join('') : '<p class="card-excerpt">No comments yet. Start the conversation.</p>';
  document.querySelectorAll('[data-delete-comment]').forEach(btn => btn.onclick = () => deleteComment(btn.dataset.deleteComment));
}
function editPost(post) { closeModal('post'); $('postId').value = post._id; $('postTitle').value = post.title; $('postExcerpt').value = post.excerpt || ''; $('postContent').value = post.content; $('postCategory').value = post.category || 'General'; $('editorTitle').textContent = 'Edit your story'; $('publishButton').textContent = 'Save changes ↗'; $('write').scrollIntoView({ behavior:'smooth' }); }
function resetEditor() { $('postForm').reset(); $('postId').value = ''; $('editorTitle').textContent = 'Create a story'; $('publishButton').textContent = 'Publish story ↗'; setMessage('editorMessage',''); }
async function deletePost(id) { if (!confirm('Delete this story permanently?')) return; try { await api(`/posts/${id}`, { method:'DELETE' }); closeModal('post'); toast('Story deleted.'); await loadPosts(); } catch (err) { toast(err.message); } }
async function deleteComment(id) { if (!state.currentPost) return; try { await api(`/posts/${state.currentPost._id}/comments/${id}`, { method:'DELETE' }); await openPost(state.currentPost._id); } catch (err) { toast(err.message); } }

$('authButton').addEventListener('click', () => { if (state.user) { state.token = ''; localStorage.removeItem('ink_token'); setUser(null); toast('Signed out.'); } else openAuth('login'); });
$('writeSignIn').addEventListener('click', () => openAuth('login'));
$('loginTab').addEventListener('click', () => openAuth('login'));
$('registerTab').addEventListener('click', () => openAuth('register'));
document.querySelectorAll('[data-close]').forEach(el => el.addEventListener('click', () => closeModal(el.dataset.close)));
$('authForm').addEventListener('submit', async e => {
  e.preventDefault(); setMessage('authMessage','Working...');
  try {
    const mode = state.authMode;
    const payload = { email:$('authEmail').value, password:$('authPassword').value };
    if (mode === 'register') payload.name = $('authName').value;
    const data = await api(`/auth/${mode === 'register' ? 'register' : 'login'}`, { method:'POST', body:JSON.stringify(payload) });
    state.token = data.token; localStorage.setItem('ink_token', state.token); setUser(data.user); closeModal('auth'); $('authForm').reset(); toast(mode === 'register' ? 'Account created. Welcome!' : 'Welcome back!');
  } catch (err) { setMessage('authMessage', err.message); }
});
$('postForm').addEventListener('submit', async e => {
  e.preventDefault(); setMessage('editorMessage','Saving your story...');
  const id = $('postId').value;
  const payload = { title:$('postTitle').value, excerpt:$('postExcerpt').value, content:$('postContent').value, category:$('postCategory').value };
  try { await api(id ? `/posts/${id}` : '/posts', { method:id ? 'PUT' : 'POST', body:JSON.stringify(payload) }); resetEditor(); toast(id ? 'Story updated.' : 'Your story is live!'); await loadPosts(); }
  catch (err) { setMessage('editorMessage', err.message); }
});
$('cancelEdit').addEventListener('click', resetEditor);
$('commentForm').addEventListener('submit', async e => {
  e.preventDefault(); if (!state.user) { closeModal('post'); openAuth('login'); return; }
  try { await api(`/posts/${state.currentPost._id}/comments`, { method:'POST', body:JSON.stringify({ text:$('commentText').value }) }); $('commentText').value = ''; await openPost(state.currentPost._id); toast('Comment added.'); }
  catch (err) { setMessage('commentMessage', err.message); }
});
let searchTimer; $('searchInput').addEventListener('input', () => { clearTimeout(searchTimer); searchTimer = setTimeout(loadPosts, 250); });
$('categoryFilter').addEventListener('change', loadPosts);
(async function init(){ await refreshUser(); await loadPosts(); })();
