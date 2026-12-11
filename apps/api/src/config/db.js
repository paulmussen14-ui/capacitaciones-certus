import pg from 'pg';
import { env } from './env.js'

export const pool = new pg.Pool(env.db);

// Si la base corta una conexión inactiva (reinicio, red...), pg emite 'error' en el pool.
// Sin este manejador Node lo trata como error no capturado y se cierra toda la API.
pool.on('error', (error) => {
    console.error('Error inesperado en una conexión inactiva de la base de datos:', error.message);
});

export const query = (text, params) => pool.query(text, params)
