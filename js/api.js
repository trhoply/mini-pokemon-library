// ========================
// API.JS — Fungsi untuk berkomunikasi dengan PokeAPI
// ========================

// URL dasar PokeAPI
const BASE_URL = 'https://pokeapi.co/api/v2';

// ========================
// FETCH DAFTAR POKEMON
// ========================

// Fungsi untuk mengambil daftar pokemon dari API
// Mengembalikan array berisi data detail setiap pokemon
const fetchPokemonList = async (limit = 150, offset = 0) => {
    try {
        // Ambil daftar nama dan URL pokemon
        const response = await fetch(`${BASE_URL}/pokemon?limit=${limit}&offset=${offset}`);

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        const data = await response.json();
        const { results } = data; // destructuring hasil API

        // Ambil detail setiap pokemon secara paralel
        const detailPromises = results.map(({ url }) => fetch(url).then((res) => res.json()));
        const pokemonList = await Promise.all(detailPromises);

        // Ekstrak data yang diperlukan dari setiap pokemon
        const hasilAkhir = pokemonList.map((pokemon) => {
            const { id, name, types, sprites, stats, height, weight, abilities } = pokemon;

            return {
                id,
                name,
                types: types.map(({ type }) => type.name),
                image: sprites.other['official-artwork'].front_default,
                stats: stats.map(({ base_stat, stat }) => ({
                    name: stat.name,
                    value: base_stat,
                })),
                height, // dalam desimeter
                weight, // dalam hektogram
                abilities: abilities.map(({ ability, is_hidden }) => ({
                    name: ability.name,
                    isHidden: is_hidden,
                })),
            };
        });

        return hasilAkhir;
    } catch (error) {
        console.error('Gagal mengambil daftar pokemon:', error);
        return null; // kembalikan null jika gagal
    }
};

// ========================
// FETCH DETAIL POKEMON
// ========================

// Fungsi untuk mengambil detail satu pokemon berdasarkan nama atau ID
const fetchPokemonDetail = async (namaAtauId) => {
    try {
        const response = await fetch(`${BASE_URL}/pokemon/${namaAtauId}`);

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        const pokemon = await response.json();
        const { id, name, types, sprites, stats, height, weight, abilities } = pokemon;

        // Kembalikan objek pokemon yang sudah dibersihkan
        return {
            id,
            name,
            types: types.map(({ type }) => type.name),
            image: sprites.other['official-artwork'].front_default,
            stats: stats.map(({ base_stat, stat }) => ({
                name: stat.name,
                value: base_stat,
            })),
            height,
            weight,
            abilities: abilities.map(({ ability, is_hidden }) => ({
                name: ability.name,
                isHidden: is_hidden,
            })),
        };
    } catch (error) {
        console.error(`Gagal mengambil detail pokemon "${namaAtauId}":`, error);
        return null; // kembalikan null jika gagal
    }
};

// ========================
// EXPORT SEMUA FUNGSI
// ========================

export { fetchPokemonList, fetchPokemonDetail };
