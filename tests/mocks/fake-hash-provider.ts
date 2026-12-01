import { HashProvider } from '@domain/providers/hash-provider';

// Hash determinístico e instantâneo: substitui o custo de CPU do bcrypt
export class FakeHashProvider implements HashProvider {
  async generateHash(payload: string): Promise<string> {
    return `hashed_${payload}`;
  }

  async compareHash(payload: string, hashed: string): Promise<boolean> {
    return `hashed_${payload}` === hashed;
  }
}
