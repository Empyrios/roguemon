import { describe, expect, it } from 'vitest';
import {
  createCoopEncounter,
  createMultiplayerRoom,
  joinMultiplayerRoom,
  lendEmergencyPokemon,
  resolveCoopBattleTurn,
  shareGoldWithPartner,
} from '../multiplayerEngine';
import { createPokemonInstance } from '../pokemonFactory';
import { SeededRng } from '../prng';
import { BIOMES } from '../../data/biomes';

describe('v1.5.0 Co-op Expansion (HYP-180..184, HYP-224, HYP-226, HYP-230, HYP-231)', () => {
  it('triggers Co-op Combo Strikes, completes coordinated objectives, and awards +250G bonus', () => {
    const rng = new SeededRng(18101);
    const p1 = createPokemonInstance({ speciesId: 6, level: 40, rng });
    const p2 = createPokemonInstance({ speciesId: 9, level: 40, rng });
    p1.moves = [{ moveId: 'flamethrower', pp: 15, maxPp: 15 }];
    p2.moves = [{ moveId: 'surf', pp: 15, maxPp: 15 }];

    const battle = createCoopEncounter({
      wave: 10,
      biome: BIOMES.plains,
      encounterType: 'wild',
      seed: 18101,
      hostName: 'Host',
      guestName: 'Guest',
      hostParty: [p1],
      guestParty: [p2],
      hostActiveIndex: 0,
      guestActiveIndex: 0,
    });

    const resolved = resolveCoopBattleTurn(
      battle,
      { type: 'MOVE', moveIndex: 0, targetEnemyIndex: 0 },
      { type: 'MOVE', moveIndex: 0, targetEnemyIndex: 0 }
    );
    expect(resolved.comboCount).toBe(1);
    expect(resolved.objectiveCompleted).toBe(true);
    expect(resolved.log.some((l) => l.includes('CO-OP COMBO STRIKE'))).toBe(true);
  });

  it('supports Partner Rescue when partner is downed and Support Aura healing', () => {
    const rng = new SeededRng(18001);
    const p1 = createPokemonInstance({ speciesId: 6, level: 30, rng });
    p1.moves = [{ moveId: 'recover', pp: 10, maxPp: 10 }];
    const p2 = createPokemonInstance({ speciesId: 9, level: 30, rng });
    p2.hp = 0; // Partner downed

    const battle = createCoopEncounter({
      wave: 15,
      biome: BIOMES.plains,
      encounterType: 'wild',
      seed: 18001,
      hostName: 'Host',
      guestName: 'Guest',
      hostParty: [p1],
      guestParty: [p2],
      hostActiveIndex: 0,
      guestActiveIndex: 0,
    });

    const rescued = resolveCoopBattleTurn(battle, { type: 'RESCUE' }, { type: 'PASS' });
    expect(rescued.guestParty[0].hp).toBeGreaterThan(0);
    expect(rescued.log.some((l) => l.includes('rescued Guest'))).toBe(true);

    // Support Aura: Host uses Recover -> also heals damaged Guest!
    rescued.hostParty[0].hp = Math.floor(rescued.hostParty[0].maxHp * 0.5);
    const prevGuestHp = rescued.guestParty[0].hp;
    const healed = resolveCoopBattleTurn(
      rescued,
      { type: 'MOVE', moveIndex: 0, targetEnemyIndex: 0 },
      { type: 'PASS' }
    );
    expect(healed.log.some((l) => l.includes('Support Aura'))).toBe(true);
    expect(healed.guestParty[0].hp).toBeGreaterThanOrEqual(prevGuestHp);
  });

  it('shares Gold and lends emergency Pokémon while building Partner Bond XP', () => {
    const rng = new SeededRng(18401);
    let room = createMultiplayerRoom('Host', 'coop', 'classic', 18401);
    room = joinMultiplayerRoom(room, 'Guest');
    room.players.host.gold = 500;
    room.players.host.party = [
      createPokemonInstance({ speciesId: 6, level: 20, rng }),
      createPokemonInstance({ speciesId: 25, level: 20, rng }),
    ];
    room.players.guest!.party = [createPokemonInstance({ speciesId: 9, level: 20, rng })];

    const shared = shareGoldWithPartner(room, 'host', 200);
    expect(shared.ok).toBe(true);
    expect(shared.room.players.host.gold).toBe(300);
    expect(shared.room.players.guest!.gold).toBe(450);

    const lent = lendEmergencyPokemon(shared.room, 'host', 1);
    expect(lent.ok).toBe(true);
    expect(lent.room.players.host.party.length).toBe(1);
    expect(lent.room.players.guest!.party.length).toBe(2);
    expect((lent.room.partnerBondXp ?? 0)).toBeGreaterThanOrEqual(45);
  });
});
