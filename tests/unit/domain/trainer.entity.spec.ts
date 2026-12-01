import { TrainerRole } from '@domain/entities/trainer-role';
import { ValidationError } from '@domain/errors/validation-error';
import { makeTrainer } from '@tests/mocks/factories';

describe('Trainer Entity (Unit)', () => {
  it('deve gerar id automaticamente e normalizar o e-mail', () => {
    const trainer = makeTrainer({ email: '  ASH@Pallet.COM ' });

    expect(trainer.id).toEqual(expect.any(String));
    expect(trainer.email).toBe('ash@pallet.com');
  });

  it('deve rejeitar e-mail em formato inválido', () => {
    expect(() => makeTrainer({ email: 'ash-sem-arroba' })).toThrow(
      ValidationError,
    );
  });

  it.each([0, -1, 10.5])('deve rejeitar idade inválida (%p)', (age) => {
    expect(() => makeTrainer({ age })).toThrow(ValidationError);
  });

  it('deve trocar o papel retornando uma nova instância e preservando os demais dados', () => {
    const trainer = makeTrainer();

    const promoted = trainer.withRole(TrainerRole.ADMIN);

    expect(promoted).not.toBe(trainer);
    expect(promoted.role).toBe(TrainerRole.ADMIN);
    expect(trainer.role).toBe(TrainerRole.USER);
    expect(promoted.id).toBe(trainer.id);
    expect(promoted.password).toBe(trainer.password);
  });

  it('não deve expor o hash da senha na serialização', () => {
    const json = makeTrainer().toJSON();

    expect(json).not.toHaveProperty('password');
    expect(json).toHaveProperty('email');
  });
});
