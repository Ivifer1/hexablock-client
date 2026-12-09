/**
 * IKeyValueStoragePort (Application Output Port - DIP)
 *
 * Asynchronous key-value persistence boundary decoupled from React Native
 * AsyncStorage or browser storage implementations.
 */
export interface IKeyValueStoragePort {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
  removeItem(key: string): Promise<void>;
}
