// ========================
// APP.JS — File utama aplikasi PokéDex
// Menginisialisasi dan menghubungkan semua modul
// ========================

// Import fungsi dari modul API
import { fetchPokemonList, fetchPokemonDetail } from './api.js';

// Import fungsi dari modul DOM
import {
    renderPokemonList,
    renderPokemonCard,
    renderPokemonDetail,
    showLoading,
    hideLoading,
    showError,
    initFilterScroll,
} from './dom.js';

// Import fungsi dari modul Storage
import {
    simpanFavorit,
    hapusFavorit,
    getFavorit,
    isFavorit,
    simpanTema,
    getTema,
} from './storage.js';

// ========================
// STATE APLIKASI
// ========================

// State global untuk menyimpan data yang sudah dimuat
const state = {
    semuaPokemon: [],       // semua pokemon yang sudah di-fetch
    pokemonTampil: [],      // pokemon yang sedang ditampilkan (setelah filter/search)
    filterTipeAktif: 'semua', // tipe yang sedang aktif di filter
    kataPencarian: '',      // kata kunci pencarian saat ini
    sedangMemuat: false,    // flag apakah sedang loading
    isModeFavorit: false,   // flag mode halaman favorit
};

// ========================
// REFERENSI ELEMEN DOM
// ========================

// Fungsi untuk mengambil referensi semua elemen DOM yang dibutuhkan
const getElemenDOM = () => ({
    gridPokemon: document.getElementById('grid-pokemon'),
    areaLoading: document.getElementById('area-loading'),
    areaError: document.getElementById('area-error'),
    areaKosong: document.getElementById('area-kosong'),
    inputPencarian: document.getElementById('input-pencarian'),
    filterTipe: document.getElementById('filter-tipe'),
    tombolTema: document.getElementById('tombol-tema'),
    tombolFavorit: document.getElementById('tombol-favorit'),
    jumlahFavorit: document.getElementById('jumlah-favorit'),
    overlayModal: document.getElementById('overlay-modal'),
    modalDetail: document.getElementById('modal-detail'),
    kontenModal: document.getElementById('konten-modal'),
    tombolTutupModal: document.getElementById('tombol-tutup-modal'),
    tombolKategori: document.getElementById('tombol-kategori'),
    sidebarFilter: document.getElementById('sidebar-filter'),
    sidebarBackdrop: document.getElementById('sidebar-backdrop'),
    tombolTutupSidebar: document.getElementById('tombol-tutup-sidebar'),
    kontenUtama: document.getElementById('konten-utama'),
});

// ========================
// INISIALISASI TEMA
// ========================

// Fungsi untuk menginisialisasi tema dari localStorage
const inisialisasiTema = () => {
    const temaTersimpan = getTema();
    document.documentElement.setAttribute('data-tema', temaTersimpan);
};

// ========================
// TOGGLE TEMA GELAP/TERANG
// ========================

// Fungsi untuk mengganti tema antara gelap dan terang
const toggleTema = () => {
    const temaSekarang = document.documentElement.getAttribute('data-tema');
    const temaBaru = temaSekarang === 'gelap' ? 'terang' : 'gelap';

    document.documentElement.setAttribute('data-tema', temaBaru);
    simpanTema(temaBaru); // simpan preferensi ke localStorage
};

// ========================
// UPDATE JUMLAH FAVORIT
// ========================

// Fungsi untuk memperbarui badge jumlah favorit di navbar
const updateJumlahFavorit = () => {
    const elemen = getElemenDOM();
    const favorit = getFavorit();
    elemen.jumlahFavorit.textContent = favorit.length;
};

// ========================
// HANDLE KLIK FAVORIT
// ========================

// Fungsi yang dipanggil saat tombol favorit di kartu diklik
const handleFavoritClick = (pokemonId, elemenKartu) => {
    if (isFavorit(pokemonId)) {
        hapusFavorit(pokemonId); // hapus jika sudah favorit
        
        // Animasi hapus kartu jika di halaman favorit
        if (state.isModeFavorit && elemenKartu) {
            elemenKartu.style.transition = 'all 0.3s ease';
            elemenKartu.style.transform = 'scale(0.8)';
            elemenKartu.style.opacity = '0';
            
            setTimeout(() => {
                elemenKartu.remove();
                // Jika favorit jadi kosong, render ulang buat nampilin tulisan kosong
                if (getFavorit().length === 0) {
                    renderUlangDaftar();
                }
            }, 300);
            updateJumlahFavorit();
            return; // Jangan render ulang semua biar animasinya jalan
        }
    } else {
        simpanFavorit(pokemonId); // simpan jika belum favorit
    }

    updateJumlahFavorit();
    renderUlangDaftar(); // render ulang untuk memperbarui ikon hati
};

// ========================
// HANDLE KLIK KARTU (DETAIL)
// ========================

// Fungsi yang dipanggil saat kartu pokemon diklik untuk melihat detail
const handleCardClick = (pokemon) => {
    const elemen = getElemenDOM();

    // Render konten detail ke dalam modal
    renderPokemonDetail(pokemon, elemen.kontenModal);

    // Tampilkan modal
    elemen.overlayModal.classList.remove('tersembunyi');
    elemen.overlayModal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden'; // cegah scroll di belakang modal
};

// ========================
// TUTUP MODAL DETAIL
// ========================

// Fungsi untuk menutup modal detail pokemon
const tutupModal = () => {
    const elemen = getElemenDOM();
    elemen.overlayModal.classList.add('tersembunyi');
    elemen.overlayModal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = ''; // kembalikan scroll
};

// ========================
// FILTER DAN PENCARIAN
// ========================

// Fungsi untuk memfilter pokemon berdasarkan tipe dan kata pencarian
const filterPokemon = () => {
    const { semuaPokemon, filterTipeAktif, kataPencarian, isModeFavorit } = state;
    let hasil = [...semuaPokemon]; // spread operator untuk copy array

    // Jika mode favorit, HANYA tampilkan pokemon favorit
    if (isModeFavorit) {
        const favoritIds = getFavorit();
        hasil = hasil.filter(p => favoritIds.includes(p.id.toString()) || favoritIds.includes(p.id));
    } else {
        // Filter berdasarkan tipe jika bukan "semua"
        if (filterTipeAktif !== 'semua') {
            const hasilFilter = [];
            for (const pokemon of hasil) {
                if (pokemon.types.includes(filterTipeAktif)) {
                    hasilFilter.push(pokemon);
                }
            }
            hasil = hasilFilter;
        }

        // Filter berdasarkan kata pencarian (case-insensitive)
        if (kataPencarian.trim() !== '') {
            const keyword = kataPencarian.toLowerCase();
            const hasilCari = [];
            for (const pokemon of hasil) {
                if (pokemon.name.toLowerCase().includes(keyword)) {
                    hasilCari.push(pokemon);
                }
            }
            hasil = hasilCari;
        }
    }

    state.pokemonTampil = hasil;
    return hasil;
};

// ========================
// RENDER ULANG DAFTAR
// ========================

// Fungsi untuk merender ulang daftar pokemon setelah filter/search berubah
const renderUlangDaftar = () => {
    const elemen = getElemenDOM();
    const hasilFilter = filterPokemon();

    // Sembunyikan area error
    elemen.areaError.classList.add('tersembunyi');

    if (hasilFilter.length === 0) {
        // Tampilkan pesan kosong jika tidak ada hasil
        elemen.gridPokemon.innerHTML = '';
        elemen.areaKosong.classList.remove('tersembunyi');
    } else {
        // Sembunyikan pesan kosong dan render daftar
        elemen.areaKosong.classList.add('tersembunyi');
        renderPokemonList(hasilFilter, elemen.gridPokemon, handleCardClick, handleFavoritClick);
    }
};

// ========================
// HANDLE PENCARIAN
// ========================

// Fungsi yang dipanggil saat user mengetik di kolom pencarian
const handlePencarian = (event) => {
    state.kataPencarian = event.target.value;
    renderUlangDaftar();
};

// ========================
// HANDLE FILTER TIPE
// ========================

// Fungsi yang dipanggil saat user mengklik chip filter tipe
const handleFilterTipe = (event) => {
    const target = event.target;

    // Pastikan yang diklik adalah chip tipe
    if (!target.classList.contains('chip-tipe')) {
        return;
    }

    const elemen = getElemenDOM();
    const tipeDipilih = target.getAttribute('data-tipe');

    // Update state filter
    state.filterTipeAktif = tipeDipilih;

    // Update tampilan chip aktif
    const semuaChip = elemen.filterTipe.querySelectorAll('.chip-tipe');
    for (const chip of semuaChip) {
        chip.classList.remove('aktif');
    }
    target.classList.add('aktif');

    renderUlangDaftar();
};

// ========================
// MUAT DATA POKEMON
// ========================

// Fungsi utama untuk memuat data pokemon dari API
const muatPokemon = async () => {
    const elemen = getElemenDOM();

    // Set state loading
    state.sedangMemuat = true;
    elemen.inputPencarian.disabled = true; // nonaktifkan input saat loading

    // Sembunyikan area error dan kosong
    elemen.areaError.classList.add('tersembunyi');
    elemen.areaKosong.classList.add('tersembunyi');
    elemen.gridPokemon.innerHTML = '';

    // Tampilkan skeleton loading
    showLoading(elemen.areaLoading, 150);

    // Fetch data dari API
    const data = await fetchPokemonList(150, 0);

    // Sembunyikan loading
    hideLoading(elemen.areaLoading);

    if (data === null) {
        // Tampilkan error jika fetch gagal
        showError(elemen.areaError, 'Gagal memuat data Pokémon. Periksa koneksi internet Anda.', muatPokemon);
        state.sedangMemuat = false;
        elemen.inputPencarian.disabled = false;
        return;
    }

    // Simpan data ke state
    state.semuaPokemon = data;
    state.pokemonTampil = [...data]; // spread untuk copy

    // Render daftar pokemon
    renderPokemonList(data, elemen.gridPokemon, handleCardClick, handleFavoritClick);

    // Update state
    state.sedangMemuat = false;
    elemen.inputPencarian.disabled = false; // aktifkan kembali input
};

// ========================
// TOGGLE SIDEBAR KATEGORI (OPTION 1 DRAWER)
// ========================

// Fungsi untuk membuka / menutup sidebar filter kategori (Slide-in Drawer)
const toggleSidebarKategori = (buka = null) => {
    const elemen = getElemenDOM();
    if (!elemen.sidebarFilter) return;

    const sedangAktif = elemen.sidebarFilter.classList.contains('aktif');
    const harusBuka = buka !== null ? buka : !sedangAktif;

    if (harusBuka) {
        elemen.sidebarFilter.classList.add('aktif');
        if (elemen.sidebarBackdrop) elemen.sidebarBackdrop.classList.add('aktif');
        if (elemen.tombolKategori) elemen.tombolKategori.classList.add('aktif');
        document.body.style.overflow = 'hidden'; // cegah scroll saat drawer melayang terbuka
    } else {
        elemen.sidebarFilter.classList.remove('aktif');
        if (elemen.sidebarBackdrop) elemen.sidebarBackdrop.classList.remove('aktif');
        if (elemen.tombolKategori) elemen.tombolKategori.classList.remove('aktif');
        document.body.style.overflow = ''; // kembalikan scroll
    }
};

// ========================
// TOGGLE MODE FAVORIT
// ========================

const toggleModeFavorit = (paksaAktif = null) => {
    const elemen = getElemenDOM();
    const heroSection = document.getElementById('hero-section');
    const kategoriContainer = document.querySelector('.kategori-container');
    const logoDex = document.querySelector('.navbar__title');

    state.isModeFavorit = paksaAktif !== null ? paksaAktif : !state.isModeFavorit;

    if (state.isModeFavorit) {
        // Masuk mode favorit: Sembunyikan hero & kategori
        if (heroSection) heroSection.classList.add('tersembunyi');
        if (kategoriContainer) kategoriContainer.classList.add('tersembunyi');
        
        elemen.tombolFavorit.style.color = 'var(--warna-utama)';
        elemen.inputPencarian.value = '';
        state.kataPencarian = '';
        state.filterTipeAktif = 'semua';
        logoDex.style.cursor = 'pointer';

        // Reset class aktif pada kategori
        const semuaChip = elemen.filterTipe.querySelectorAll('.chip-tipe');
        for (const chip of semuaChip) {
            chip.classList.remove('aktif');
            if(chip.getAttribute('data-tipe') === 'semua') chip.classList.add('aktif');
        }
    } else {
        // Keluar mode favorit: Munculkan kembali hero & kategori
        if (heroSection) heroSection.classList.remove('tersembunyi');
        if (kategoriContainer) kategoriContainer.classList.remove('tersembunyi');
        
        elemen.tombolFavorit.style.color = '';
        logoDex.style.cursor = 'default';
    }

    renderUlangDaftar();
};

// ========================
// SETUP EVENT LISTENERS
// ========================

// Fungsi untuk memasang semua event listener
const setupEventListeners = () => {
    const elemen = getElemenDOM();

    // Event: toggle sidebar kategori dari navbar, tombol X, dan backdrop
    if (elemen.tombolKategori) elemen.tombolKategori.addEventListener('click', () => toggleSidebarKategori());
    if (elemen.tombolTutupSidebar) elemen.tombolTutupSidebar.addEventListener('click', () => toggleSidebarKategori(false));
    if (elemen.sidebarBackdrop) elemen.sidebarBackdrop.addEventListener('click', () => toggleSidebarKategori(false));

    // Event: masuk/keluar mode favorit
    elemen.tombolFavorit.addEventListener('click', () => toggleModeFavorit());
    
    // Event: klik logo untuk kembali ke beranda
    const logoDex = document.querySelector('.navbar__title');
    if (logoDex) {
        logoDex.addEventListener('click', () => {
            if (state.isModeFavorit) toggleModeFavorit(false);
        });
    }

    // Event: ketik di kolom pencarian
    elemen.inputPencarian.addEventListener('input', handlePencarian);

    // Event: klik chip filter tipe (delegasi event)
    elemen.filterTipe.addEventListener('click', handleFilterTipe);

    // Event: toggle tema gelap/terang
    elemen.tombolTema.addEventListener('click', toggleTema);

    // Event: tutup modal dengan tombol X
    elemen.tombolTutupModal.addEventListener('click', tutupModal);

    // Event: tutup modal dengan klik overlay (di luar modal)
    elemen.overlayModal.addEventListener('click', (e) => {
        if (e.target === elemen.overlayModal) {
            tutupModal(); // tutup hanya jika klik di overlay, bukan di modal
        }
    });

    // Event: tutup modal & sidebar dengan tombol Escape
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            const overlay = document.getElementById('overlay-modal');
            if (overlay && !overlay.classList.contains('tersembunyi')) {
                tutupModal();
            }
            const sidebar = document.getElementById('sidebar-filter');
            if (sidebar && sidebar.classList.contains('aktif')) {
                toggleSidebarKategori(false);
            }
        }
    });
};

// ========================
// INISIALISASI APLIKASI
// ========================

// Fungsi utama untuk memulai aplikasi
const initApp = async () => {
    // 1. Muat preferensi tema dari localStorage
    inisialisasiTema();

    // 2. Update badge jumlah favorit
    updateJumlahFavorit();

    // 3. Pasang semua event listener & scroll filter
    setupEventListeners();
    initFilterScroll();

    // 4. Muat data pokemon dari API
    await muatPokemon();
};

// ========================
// JALANKAN APLIKASI
// ========================

// Tunggu DOM selesai dimuat, lalu inisialisasi aplikasi
document.addEventListener('DOMContentLoaded', initApp);
