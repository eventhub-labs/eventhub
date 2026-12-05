// Without this, import.meta.env.VITE_API_URL is typed as `any`.
// No imports here: they would turn this file into a module and break the augmentation.
interface ImportMetaEnv {
  readonly VITE_API_URL: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
