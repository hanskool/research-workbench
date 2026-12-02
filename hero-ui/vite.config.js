import {defineConfig} from 'vite';
import {fileURLToPath, URL} from 'node:url';
import react from '@vitejs/plugin-react';
import tailwind from '@tailwindcss/vite';
import {viteSingleFile} from 'vite-plugin-singlefile';
export default defineConfig({resolve:{alias:{'@':fileURLToPath(new URL('./src',import.meta.url))}},plugins:[react(),tailwind(),viteSingleFile()],build:{target:'es2022'}});
