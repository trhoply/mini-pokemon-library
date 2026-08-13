// ========================
// DOM.JS — Fungsi untuk manipulasi DOM
// ========================

import { isFavorit } from './storage.js';

// ========================
// PETA WARNA TIPE POKEMON
// ========================

// Objek pemetaan tipe ke warna CSS variable
const WARNA_TIPE = {
    normal: 'var(--tipe-normal)',
    fire: 'var(--tipe-fire)',
    water: 'var(--tipe-water)',
    grass: 'var(--tipe-grass)',
    electric: 'var(--tipe-electric)',
    ice: 'var(--tipe-ice)',
    fighting: 'var(--tipe-fighting)',
    poison: 'var(--tipe-poison)',
    ground: 'var(--tipe-ground)',
    flying: 'var(--tipe-flying)',
    psychic: 'var(--tipe-psychic)',
    bug: 'var(--tipe-bug)',
    rock: 'var(--tipe-rock)',
    ghost: 'var(--tipe-ghost)',
    dragon: 'var(--tipe-dragon)',
    dark: 'var(--tipe-dark)',
    steel: 'var(--tipe-steel)',
    fairy: 'var(--tipe-fairy)',
};

// Peta nama stat dari API ke label yang lebih pendek
const LABEL_STAT = {
    'hp': 'HP',
    'attack': 'Attack',
    'defense': 'Defense',
    'special-attack': 'Sp. Atk',
    'special-defense': 'Sp. Def',
    'speed': 'Speed',
};

// ========================
// RENDER DAFTAR POKEMON
// ========================

// Fungsi untuk merender seluruh daftar pokemon ke grid
const renderPokemonList = (daftarPokemon, containerElement, onCardClick, onFavoritClick) => {
    // Kosongkan container sebelum merender ulang
    containerElement.innerHTML = '';

    if (!daftarPokemon || daftarPokemon.length === 0) {
        return; // jangan render apa-apa jika kosong
    }

    // Gunakan for...of untuk iterasi daftar pokemon
    for (const pokemon of daftarPokemon) {
        const kartu = renderPokemonCard(pokemon, onCardClick, onFavoritClick);
        containerElement.appendChild(kartu);
    }
};

// ========================
// RENDER SATU KARTU POKEMON
// ========================

// Fungsi untuk membuat satu elemen kartu pokemon
const renderPokemonCard = (pokemon, onCardClick, onFavoritClick) => {
    const { id, name, types, image } = pokemon;
    const sudahFavorit = isFavorit(id);

    // Buat elemen article sebagai kartu
    const article = document.createElement('article');
    article.classList.add('kartu-pokemon');
    article.setAttribute('data-id', id);
    article.setAttribute('role', 'button');
    article.setAttribute('tabindex', '0');
    article.setAttribute('aria-label', `Lihat detail ${name}`);

    // Buat badge tipe pokemon
    let tipeBadgeHTML = '';
    for (const tipe of types) {
        tipeBadgeHTML += `<span class="badge-tipe badge-tipe--${tipe}">${tipe}</span>`;
    }

    // Ikon hati untuk favorit (SVG berubah berdasarkan status)
    const ikonHati = sudahFavorit
        ? `<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>`
        : `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>`;

    // Isi kartu menggunakan template literal
    article.innerHTML = `
        <button class="kartu__btn-favorit ${sudahFavorit ? 'aktif' : ''}" aria-label="${sudahFavorit ? 'Hapus dari' : 'Tambah ke'} favorit" data-id="${id}">
            ${ikonHati}
        </button>
        <span class="kartu__id">$${id}</span>
        <figure class="kartu__gambar-wrapper">
            <img
                class="kartu__gambar"
                src="${image}"
                alt="Gambar pokemon ${name}"
                loading="lazy"
            >
        </figure>
        <figcaption class="kartu__nama">${name}</figcaption>
        <div class="kartu__tipe-container">
            ${tipeBadgeHTML}
        </div>
    `;

    // Event listener untuk klik kartu → tampilkan detail
    article.addEventListener('click', (e) => {
        // Jangan trigger detail jika yang diklik adalah tombol favorit
        if (e.target.closest('.kartu__btn-favorit')) {
            return;
        }
        onCardClick(pokemon);
    });

    // Event listener untuk tombol keyboard Enter/Space
    article.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onCardClick(pokemon);
        }
    });

    // Event listener untuk tombol favorit
    const tombolFavorit = article.querySelector('.kartu__btn-favorit');
    tombolFavorit.addEventListener('click', (e) => {
        e.stopPropagation(); // cegah event bubble ke kartu
        onFavoritClick(id);
    });

    return article;
};

// ========================
// RENDER DETAIL POKEMON (MODAL)
// ========================

// Fungsi untuk merender konten detail pokemon di dalam modal
const renderPokemonDetail = (pokemon, containerElement) => {
    const { id, name, types, image, stats, height, weight, abilities } = pokemon;

    // Buat badge tipe untuk detail
    let tipeBadgeHTML = '';
    for (const tipe of types) {
        tipeBadgeHTML += `<span class="detail__tipe-badge badge-tipe--${tipe}">${tipe}</span>`;
    }

    // Buat bar statistik
    let statsHTML = '';
    for (const stat of stats) {
        const { name: namaStatRaw, value } = stat;
        const labelStat = LABEL_STAT[namaStatRaw] || namaStatRaw;
        const persen = Math.min((value / 255) * 100, 100); // 255 adalah max stat
        const kelasWarna = getKelasWarnaStat(value);

        statsHTML += `
            <div class="stat-baris">
                <span class="stat-baris__label">${labelStat}</span>
                <span class="stat-baris__nilai">${value}</span>
                <div class="stat-baris__bar-luar">
                    <div class="stat-baris__bar-dalam ${kelasWarna}" style="width: ${persen}%"></div>
                </div>
            </div>
        `;
    }

    // Buat tag kemampuan
    let abilitiesHTML = '';
    for (const ability of abilities) {
        const { name: namaAbility, isHidden } = ability;
        const label = isHidden ? `${namaAbility} (hidden)` : namaAbility;
        abilitiesHTML += `<span class="ability-tag">${label}</span>`;
    }

    // Konversi tinggi dan berat ke satuan yang lebih umum
    const tinggiMeter = (height / 10).toFixed(1); // desimeter ke meter
    const beratKg = (weight / 10).toFixed(1); // hektogram ke kilogram

    // Isi konten modal menggunakan template literal
    containerElement.innerHTML = `
        <div class="detail__header">
            <div class="detail__gambar-wrapper">
                <div class="detail__gambar-bg"></div>
                <img class="detail__gambar" src="${image}" alt="Gambar detail pokemon ${name}">
            </div>
            <p class="detail__id">$${id}</p>
            <h2 class="detail__nama">${name}</h2>
            <div class="detail__tipe-container">
                ${tipeBadgeHTML}
            </div>
        </div>

        <div class="detail__info-fisik">
            <div class="info-fisik__item">
                <p class="info-fisik__label">Tinggi</p>
                <p class="info-fisik__nilai">${tinggiMeter} m</p>
            </div>
            <div class="info-fisik__item">
                <p class="info-fisik__label">Berat</p>
                <p class="info-fisik__nilai">${beratKg} kg</p>
            </div>
        </div>

        <div class="detail__stats">
            <p class="detail__section-title">Base Stats</p>
            ${statsHTML}
        </div>

        <div class="detail__abilities">
            <p class="detail__section-title">Abilities</p>
            <div class="abilities-list">
                ${abilitiesHTML}
            </div>
        </div>
    `;
};

// ========================
// HELPER WARNA STAT BAR
// ========================

// Fungsi untuk menentukan kelas warna bar berdasarkan nilai stat
const getKelasWarnaStat = (nilai) => {
    if (nilai < 50) {
        return 'stat-bar--rendah'; // merah untuk stat rendah
    } else if (nilai < 80) {
        return 'stat-bar--sedang'; // kuning untuk stat sedang
    } else if (nilai < 120) {
        return 'stat-bar--tinggi'; // hijau untuk stat tinggi
    } else {
        return 'stat-bar--super'; // biru untuk stat super tinggi
    }
};

// ========================
// TAMPILKAN LOADING SKELETON
// ========================

// Fungsi untuk menampilkan skeleton loading cards
const showLoading = (containerElement, jumlah = 150) => {
    containerElement.innerHTML = '';

    for (let i = 0; i < jumlah; i++) {
        const skeleton = document.createElement('div');
        skeleton.classList.add('skeleton-kartu');

        skeleton.innerHTML = `
            <div class="skeleton-elemen skeleton-gambar"></div>
            <div class="skeleton-elemen skeleton-nama"></div>
            <div class="skeleton-tipe-wrapper">
                <div class="skeleton-elemen skeleton-tipe"></div>
                <div class="skeleton-elemen skeleton-tipe"></div>
            </div>
        `;

        containerElement.appendChild(skeleton);
    }
};

// ========================
// SEMBUNYIKAN LOADING
// ========================

// Fungsi untuk menyembunyikan skeleton loading
const hideLoading = (containerElement) => {
    containerElement.innerHTML = '';
};

// ========================
// TAMPILKAN ERROR
// ========================

// Fungsi untuk menampilkan pesan error
const showError = (containerElement, pesan, onRetry) => {
    containerElement.classList.remove('tersembunyi');

    containerElement.innerHTML = `
        <div class="area-error__ikon">
            <svg viewBox="0 0 24 24" width="48" height="48" fill="none" stroke="currentColor" stroke-width="1.5">
                <circle cx="12" cy="12" r="10"/>
                <line x1="12" y1="8" x2="12" y2="12"/>
                <circle cx="12" cy="16" r="0.5" fill="currentColor"/>
            </svg>
        </div>
        <p class="area-error__judul">Terjadi Kesalahan</p>
        <p class="area-error__pesan">${pesan}</p>
        <button class="btn-coba-lagi" id="btn-coba-lagi">Coba Lagi</button>
    `;

    // Pasang event listener pada tombol coba lagi
    const tombolRetry = containerElement.querySelector('#btn-coba-lagi');
    if (tombolRetry && onRetry) {
        tombolRetry.addEventListener('click', onRetry);
    }
};


// ========================
// ANIMASI SCROLL FILTER TIPE
// ========================

const initFilterScroll = () => {
    const filterScroll = document.getElementById('filter-tipe');
    const btnKiri = document.getElementById('scrollKiri');
    const btnKanan = document.getElementById('scrollKanan');

    // Pastikan elemennya ada di HTML supaya nggak error
    if (!filterScroll || !btnKiri || !btnKanan) return;

    const scrollAmount = 300; // Jarak geser per klik

    // Event klik tombol kiri
    btnKiri.addEventListener('click', () => {
        filterScroll.scrollBy({ left: -scrollAmount, behavior: 'smooth' });
    });

    // Event klik tombol kanan
    btnKanan.addEventListener('click', () => {
        filterScroll.scrollBy({ left: scrollAmount, behavior: 'smooth' });
    });

    // Fungsi untuk menyembunyikan/menampilkan tombol saat mentok
    const handleScrollButtons = () => {
        // Cek mentok kiri
        if (filterScroll.scrollLeft <= 0) {
            btnKiri.style.opacity = '0';
            btnKiri.style.pointerEvents = 'none';
            btnKiri.style.transform = 'translateY(-50%) scale(0.8)';
        } else {
            btnKiri.style.opacity = '1';
            btnKiri.style.pointerEvents = 'auto';
            btnKiri.style.transform = 'translateY(-50%) scale(1)';
        }

        // Cek mentok kanan
        const maxScrollLeft = filterScroll.scrollWidth - filterScroll.clientWidth;
        if (Math.ceil(filterScroll.scrollLeft) >= maxScrollLeft - 1) {
            btnKanan.style.opacity = '0';
            btnKanan.style.pointerEvents = 'none';
            btnKanan.style.transform = 'translateY(-50%) scale(0.8)';
        } else {
            btnKanan.style.opacity = '1';
            btnKanan.style.pointerEvents = 'auto';
            btnKanan.style.transform = 'translateY(-50%) scale(1)';
        }
    };

    // Pasang listener biar responsif pas digeser atau di-resize
    filterScroll.addEventListener('scroll', handleScrollButtons);
    window.addEventListener('resize', handleScrollButtons);

    // Panggil sekali saat dimuat buat ngecek posisi awal
    handleScrollButtons();
};

// ========================
// UPDATE SATU KARTU FAVORIT (TANPA RE-RENDER SEMUA)
// ========================

// Fungsi untuk memperbarui tampilan tombol favorit pada satu kartu saja
// tanpa merender ulang seluruh daftar pokemon
const updateKartuFavorit = (pokemonId, statusFavoritBaru) => {
    // Cari kartu berdasarkan data-id
    const kartu = document.querySelector(`[data-id="${pokemonId}"]`);
    if (!kartu) return; // kartu tidak ditemukan, keluar

    const tombolFavorit = kartu.querySelector('.kartu__btn-favorit');
    if (!tombolFavorit) return;

    // Ikon hati penuh (sudah favorit)
    const ikonHatiPenuh = `<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>`;

    // Ikon hati kosong (belum favorit)
    const ikonHatiKosong = `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>`;

    if (statusFavoritBaru) {
        // Tambah kelas aktif dan update ikon ke hati penuh
        tombolFavorit.classList.add('aktif');
        tombolFavorit.innerHTML = ikonHatiPenuh;
        tombolFavorit.setAttribute('aria-label', 'Hapus dari favorit');
    } else {
        // Hapus kelas aktif dan update ikon ke hati kosong
        tombolFavorit.classList.remove('aktif');
        tombolFavorit.innerHTML = ikonHatiKosong;
        tombolFavorit.setAttribute('aria-label', 'Tambah ke favorit');
    }
};

// ========================
// EXPORT SEMUA FUNGSI
// ========================

export {
    renderPokemonList,
    renderPokemonCard,
    renderPokemonDetail,
    showLoading,
    hideLoading,
    showError,
    initFilterScroll,
    updateKartuFavorit,
};

