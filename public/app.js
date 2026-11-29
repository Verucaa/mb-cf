const API_BASE = '/api/proxy'; // Untuk Vercel. Jika Cloudflare, sesuaikan endpoint worker Anda.

// 1. Lazy Loading & Fetch Data
async function loadTrending() {
    const grid = document.getElementById('movieGrid');
    const loader = document.getElementById('loader');
    grid.innerHTML = '';
    
    try {
        const res = await fetch(`${API_BASE}?action=trending`);
        const data = await res.json();
        
        // Cek apakah data berupa array (sesuaikan dengan struktur API moviebox)
        const movies = data.subjectList || data.items || data.list || (Array.isArray(data) ? data : []);
        
        if(movies.length === 0) throw new Error("Tidak ada film.");

        // Render menggunakan Intersection Observer untuk Lazy Loading Gambar
        const imgObserver = new IntersectionObserver((entries, obs) => {
            entries.forEach(entry => {
                if(entry.isIntersecting) {
                    const img = entry.target;
                    img.src = img.dataset.src;
                    obs.unobserve(img);
                }
            });
        }, { rootMargin: "200px" });

        movies.forEach(movie => {
            const s = movie.subject || movie;
            const card = document.createElement('div');
            card.className = 'movie-card';
            card.onclick = () => openMovie(s);
            
            card.innerHTML = `
                <img data-src="${s.cover?.url || 'https://via.placeholder.com/300x450/27187E/F7F7FF?text=17XXI'}" alt="${s.title}">
                <div class="movie-info">
                    <h3>${s.title}</h3>
                    <p>${s.releaseDate || 'N/A'} • ⭐ ${s.imdbRatingValue || 'N/A'}</p>
                </div>
            `;
            grid.appendChild(card);
            imgObserver.observe(card.querySelector('img'));
        });
    } catch (error) {
        loader.innerText = "Gagal memuat film: " + error.message;
    }
}

// 2. Pencarian
async function searchMovie() {
    const q = document.getElementById('searchInput').value;
    if(!q) return loadTrending();
    
    const grid = document.getElementById('movieGrid');
    grid.innerHTML = '<div id="loader" class="loader">Mencari...</div>';
    
    try {
        const res = await fetch(`${API_BASE}?action=search&q=${encodeURIComponent(q)}`);
        const data = await res.json();
        const movies = data.subjectList || data.items || (Array.isArray(data) ? data : []);
        
        grid.innerHTML = '';
        if(movies.length === 0) return grid.innerHTML = '<p style="text-align:center;width:100%">Film tidak ditemukan.</p>';
        
        // Render sama seperti di atas...
        // (Sederhananya, panggil ulang fungsi render dengan data baru)
        renderMovies(movies);
    } catch (e) {
        grid.innerHTML = `<p style="color:red;">${e.message}</p>`;
    }
}

function renderMovies(movies) {
    const grid = document.getElementById('movieGrid');
    grid.innerHTML = '';
    movies.forEach(movie => {
        const s = movie.subject || movie;
        const card = document.createElement('div');
        card.className = 'movie-card';
        card.onclick = () => openMovie(s);
        card.innerHTML = `
            <img loading="lazy" src="${s.cover?.url || 'https://via.placeholder.com/300x450/27187E/F7F7FF?text=17XXI'}" alt="${s.title}">
            <div class="movie-info">
                <h3>${s.title}</h3>
                <p>${s.releaseDate || 'N/A'}</p>
            </div>
        `;
        grid.appendChild(card);
    });
}

// 3. Buka Modal & Ambil Streaming
async function openMovie(movie) {
    document.getElementById('playerModal').classList.remove('hidden');
    document.getElementById('movieTitle').innerText = movie.title;
    document.getElementById('videoPlayer').src = '';
    document.getElementById('serverList').innerHTML = '<p>Memuat server...</p>';

    try {
        // Ambil detail & stream menggunakan playFull
        const id = movie.subjectId || movie.id;
        const path = movie.detailPath;
        
        // Asumsi film (se=0, ep=0)
        const res = await fetch(`${API_BASE}?action=play&id=${id}&se=0&ep=0&path=${encodeURIComponent(path)}`);
        const data = await res.json();
        
        // Ekstrak URL Stream
        const streams = data.streams || data.data?.streams || [];
        const serverList = document.getElementById('serverList');
        serverList.innerHTML = '';

        if(streams.length === 0) {
            serverList.innerHTML = '<p style="color: #F7F7FF;">Server tidak tersedia.</p>';
            return;
        }

        streams.forEach(stream => {
            if(!stream.url) return;
            const btn = document.createElement('button');
            btn.className = 'server-btn';
            btn.innerText = `Server ${stream.resolutions || stream.format || 'HD'}`;
            btn.onclick = () => playVideo(stream.url);
            serverList.appendChild(btn);
        });

        // Auto play server pertama
        playVideo(streams[0].url);

    } catch (e) {
        document.getElementById('serverList').innerHTML = `<p style="color: #ff6b6b;">Error: ${e.message}</p>`;
    }
}

// 4. Fungsi Player (Mendukung M3U8)
function playVideo(url) {
    const video = document.getElementById('videoPlayer');
    if (Hls.isSupported() && url.includes('.m3u8')) {
        const hls = new Hls();
        hls.loadSource(url);
        hls.attachMedia(video);
        hls.on(Hls.Events.MANIFEST_PARSED, () => video.play());
    } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
        video.src = url;
        video.play();
    } else {
        video.src = url;
        video.play();
    }
}

function closePlayer() {
    document.getElementById('playerModal').classList.add('hidden');
    const video = document.getElementById('videoPlayer');
    video.pause();
    video.src = '';
}

// Inisialisasi
loadTrending();
