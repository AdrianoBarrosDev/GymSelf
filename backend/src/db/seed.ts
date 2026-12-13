import { getDb } from '../config/database.js';

export const INITIAL_ACHIEVEMENTS = [
  {
    code: 'FIRST_WORKOUT',
    name: 'Primeiro Passo',
    description: 'Concluiu seu primeiro treino no GymSelf.',
    icon: 'dumbbell',
    xp_reward: 25,
    criteria: JSON.stringify({ type: 'workouts_completed', target: 1 }),
  },
  {
    code: 'FIRST_PR',
    name: 'Quebra de Limites',
    description: 'Registrou seu primeiro recorde pessoal (PR).',
    icon: 'trophy',
    xp_reward: 30,
    criteria: JSON.stringify({ type: 'prs_count', target: 1 }),
  },
  {
    code: 'TEN_WORKOUTS',
    name: 'Consistência de Ferro',
    description: 'Completou 10 treinos registrados.',
    icon: 'flame',
    xp_reward: 75,
    criteria: JSON.stringify({ type: 'workouts_completed', target: 10 }),
  },
  {
    code: 'FIRST_LVL_10',
    name: 'Músculo Veterano',
    description: 'Alcançou o nível 10 em qualquer grupo muscular.',
    icon: 'zap',
    xp_reward: 60,
    criteria: JSON.stringify({ type: 'muscle_level', target: 10 }),
  },
  {
    code: 'FIRST_DIAMOND',
    name: 'Força Diamante',
    description: 'Alcançou o rank Diamante (nível 41+) em um músculo.',
    icon: 'gem',
    xp_reward: 150,
    criteria: JSON.stringify({ type: 'muscle_level', target: 41 }),
  },
  {
    code: 'ALL_GROUPS_WEEK',
    name: 'Corpo Completo',
    description: 'Treinou todos os grandes grupos musculares na mesma semana.',
    icon: 'award',
    xp_reward: 100,
    criteria: JSON.stringify({ type: 'all_groups_week', target: 6 }),
  },
];

export function seedGlobalAchievements(): void {
  const db = getDb();
  const stmt = db.prepare(`
    INSERT OR IGNORE INTO achievements (code, name, description, icon, xp_reward, criteria)
    VALUES (?, ?, ?, ?, ?, ?)
  `);
  for (const ach of INITIAL_ACHIEVEMENTS) {
    stmt.run(ach.code, ach.name, ach.description, ach.icon, ach.xp_reward, ach.criteria);
  }
}

interface MuscleSeed {
  slug: string;
  name: string;
  anatomical_region: 'front' | 'back' | 'both';
  description: string;
}

interface GroupSeed {
  name: string;
  description: string;
  muscles: MuscleSeed[];
}

const MUSCLE_LIBRARY: GroupSeed[] = [
  {
    name: 'Peito',
    description: 'Músculos da região peitoral anterior.',
    muscles: [
      { slug: 'peitoral-maior', name: 'Peitoral maior', anatomical_region: 'front', description: 'Principal músculo do tórax responsável pela adução e flexão horizontal do braço.' },
      { slug: 'peitoral-superior', name: 'Peitoral superior', anatomical_region: 'front', description: 'Porção clavicular do peitoral, ativada em movimentos inclinados.' },
      { slug: 'peitoral-medio', name: 'Peitoral médio', anatomical_region: 'front', description: 'Porção esternal central do peitoral.' },
      { slug: 'peitoral-inferior', name: 'Peitoral inferior', anatomical_region: 'front', description: 'Porção abdominal inferior do peitoral.' },
    ],
  },
  {
    name: 'Costas',
    description: 'Músculos dorsais responsáveis por puxadas e estabilidade da coluna.',
    muscles: [
      { slug: 'latissimo-dorso', name: 'Latíssimo do dorso', anatomical_region: 'back', description: 'Grande dorsal, dá largura às costas.' },
      { slug: 'trapezio', name: 'Trapézio', anatomical_region: 'back', description: 'Região cervical e torácica superior das costas.' },
      { slug: 'romboides', name: 'Romboides', anatomical_region: 'back', description: 'Músculos profundos entre as escápulas.' },
      { slug: 'lombar', name: 'Lombar', anatomical_region: 'back', description: 'Eretores da espinha na região inferior das costas.' },
    ],
  },
  {
    name: 'Ombros',
    description: 'Deltoides responsáveis pela elevação e rotação dos braços.',
    muscles: [
      { slug: 'deltoide-anterior', name: 'Deltoide anterior', anatomical_region: 'front', description: 'Porção frontal do ombro.' },
      { slug: 'deltoide-lateral', name: 'Deltoide lateral', anatomical_region: 'both', description: 'Porção medial do ombro, responsável pela largura.' },
      { slug: 'deltoide-posterior', name: 'Deltoide posterior', anatomical_region: 'back', description: 'Porção traseira do ombro.' },
    ],
  },
  {
    name: 'Braços',
    description: 'Músculos dos membros superiores.',
    muscles: [
      { slug: 'biceps', name: 'Bíceps', anatomical_region: 'front', description: 'Bíceps braquial, flexor do cotovelo.' },
      { slug: 'braquial', name: 'Braquial', anatomical_region: 'front', description: 'Músculo profundo abaixo do bíceps.' },
      { slug: 'triceps', name: 'Tríceps', anatomical_region: 'back', description: 'Tríceps braquial, extensor do cotovelo.' },
      { slug: 'antebracos', name: 'Antebraços', anatomical_region: 'both', description: 'Flexores e extensores do punho e pegada.' },
    ],
  },
  {
    name: 'Pernas',
    description: 'Músculos dos membros inferiores.',
    muscles: [
      { slug: 'quadriceps', name: 'Quadríceps', anatomical_region: 'front', description: 'Parte frontal da coxa.' },
      { slug: 'posteriores-coxa', name: 'Posteriores de coxa', anatomical_region: 'back', description: 'Isquiotibiais na parte traseira da coxa.' },
      { slug: 'gluteos', name: 'Glúteos', anatomical_region: 'back', description: 'Extensores e estabilizadores do quadril.' },
      { slug: 'adutores', name: 'Adutores', anatomical_region: 'front', description: 'Parte interna da coxa.' },
      { slug: 'abdutores', name: 'Abdutores', anatomical_region: 'back', description: 'Parte lateral do quadril.' },
      { slug: 'panturrilhas', name: 'Panturrilhas', anatomical_region: 'back', description: 'Gastrocnêmio e sóleo na perna inferior.' },
    ],
  },
  {
    name: 'Abdômen',
    description: 'Músculos do core e estabilidade abdominal.',
    muscles: [
      { slug: 'reto-abdominal', name: 'Reto abdominal', anatomical_region: 'front', description: 'Parede frontal do abdômen.' },
      { slug: 'obliquos', name: 'Oblíquos', anatomical_region: 'front', description: 'Laterais do abdômen.' },
      { slug: 'transverso-abdominal', name: 'Transverso abdominal', anatomical_region: 'front', description: 'Camada profunda estabilizadora do core.' },
    ],
  },
];

interface ExerciseSeed {
  name: string;
  description: string;
  equipment: string;
  exercise_type: string;
  muscles: { slug: string; percentage: number; role: 'primary' | 'secondary' }[];
}

const INITIAL_EXERCISES: ExerciseSeed[] = [
  {
    name: 'Supino reto',
    description: 'Exercício clássico para força e hipertrofia do peitoral.',
    equipment: 'Barra e banco reto',
    exercise_type: 'Composto',
    muscles: [
      { slug: 'peitoral-maior', percentage: 70, role: 'primary' },
      { slug: 'triceps', percentage: 20, role: 'secondary' },
      { slug: 'deltoide-anterior', percentage: 10, role: 'secondary' },
    ],
  },
  {
    name: 'Supino inclinado',
    description: 'Ênfase na porção clavicular (superior) do peitoral.',
    equipment: 'Halteres ou barra e banco inclinado',
    exercise_type: 'Composto',
    muscles: [
      { slug: 'peitoral-superior', percentage: 65, role: 'primary' },
      { slug: 'deltoide-anterior', percentage: 20, role: 'secondary' },
      { slug: 'triceps', percentage: 15, role: 'secondary' },
    ],
  },
  {
    name: 'Crucifixo',
    description: 'Isolamento de peitoral com foco em alongamento.',
    equipment: 'Halteres ou máquina',
    exercise_type: 'Isolado',
    muscles: [
      { slug: 'peitoral-medio', percentage: 85, role: 'primary' },
      { slug: 'deltoide-anterior', percentage: 15, role: 'secondary' },
    ],
  },
  {
    name: 'Puxada frontal',
    description: 'Puxada vertical para largura das costas.',
    equipment: 'Polia alta',
    exercise_type: 'Composto',
    muscles: [
      { slug: 'latissimo-dorso', percentage: 70, role: 'primary' },
      { slug: 'biceps', percentage: 20, role: 'secondary' },
      { slug: 'romboides', percentage: 10, role: 'secondary' },
    ],
  },
  {
    name: 'Remada curvada',
    description: 'Remada livre para espessura dorsal.',
    equipment: 'Barra',
    exercise_type: 'Composto',
    muscles: [
      { slug: 'latissimo-dorso', percentage: 50, role: 'primary' },
      { slug: 'romboides', percentage: 25, role: 'secondary' },
      { slug: 'trapezio', percentage: 15, role: 'secondary' },
      { slug: 'biceps', percentage: 10, role: 'secondary' },
    ],
  },
  {
    name: 'Rosca direta',
    description: 'Exercício clássico para bíceps braquial.',
    equipment: 'Barra reta ou W',
    exercise_type: 'Isolado',
    muscles: [
      { slug: 'biceps', percentage: 75, role: 'primary' },
      { slug: 'braquial', percentage: 15, role: 'secondary' },
      { slug: 'antebracos', percentage: 10, role: 'secondary' },
    ],
  },
  {
    name: 'Tríceps pulley',
    description: 'Extensão de cotovelos na polia alta.',
    equipment: 'Polia com barra ou corda',
    exercise_type: 'Isolado',
    muscles: [
      { slug: 'triceps', percentage: 90, role: 'primary' },
      { slug: 'antebracos', percentage: 10, role: 'secondary' },
    ],
  },
  {
    name: 'Desenvolvimento com halteres',
    description: 'Empurrada vertical para ombros.',
    equipment: 'Halteres',
    exercise_type: 'Composto',
    muscles: [
      { slug: 'deltoide-anterior', percentage: 60, role: 'primary' },
      { slug: 'deltoide-lateral', percentage: 25, role: 'secondary' },
      { slug: 'triceps', percentage: 15, role: 'secondary' },
    ],
  },
  {
    name: 'Elevação lateral',
    description: 'Isolamento para deltoide lateral.',
    equipment: 'Halteres',
    exercise_type: 'Isolado',
    muscles: [
      { slug: 'deltoide-lateral', percentage: 85, role: 'primary' },
      { slug: 'trapezio', percentage: 15, role: 'secondary' },
    ],
  },
  {
    name: 'Agachamento livre',
    description: 'Exercício composto fundamental para membros inferiores.',
    equipment: 'Barra e rack',
    exercise_type: 'Composto',
    muscles: [
      { slug: 'quadriceps', percentage: 55, role: 'primary' },
      { slug: 'gluteos', percentage: 30, role: 'secondary' },
      { slug: 'lombar', percentage: 15, role: 'secondary' },
    ],
  },
  {
    name: 'Leg press',
    description: 'Empurrada de pernas guiada com alta carga.',
    equipment: 'Máquina Leg Press 45°',
    exercise_type: 'Composto',
    muscles: [
      { slug: 'quadriceps', percentage: 65, role: 'primary' },
      { slug: 'gluteos', percentage: 25, role: 'secondary' },
      { slug: 'posteriores-coxa', percentage: 10, role: 'secondary' },
    ],
  },
  {
    name: 'Mesa flexora',
    description: 'Isolamento para posteriores de coxa.',
    equipment: 'Máquina mesa flexora',
    exercise_type: 'Isolado',
    muscles: [
      { slug: 'posteriores-coxa', percentage: 85, role: 'primary' },
      { slug: 'panturrilhas', percentage: 15, role: 'secondary' },
    ],
  },
  {
    name: 'Panturrilha em pé',
    description: 'Flexão plantar para gastrocnêmio.',
    equipment: 'Máquina ou degrau',
    exercise_type: 'Isolado',
    muscles: [
      { slug: 'panturrilhas', percentage: 100, role: 'primary' },
    ],
  },
  {
    name: 'Abdominal supra',
    description: 'Flexão de tronco para reto abdominal.',
    equipment: 'Peso corporal ou colchonete',
    exercise_type: 'Isolado',
    muscles: [
      { slug: 'reto-abdominal', percentage: 80, role: 'primary' },
      { slug: 'obliquos', percentage: 20, role: 'secondary' },
    ],
  },
];

export function seedUserDefaults(userId: number): void {
  const db = getDb();
  const slugToId = new Map<string, number>();

  const insertGroup = db.prepare(
    `INSERT INTO muscle_groups (user_id, name, description) VALUES (?, ?, ?)`
  );
  const insertMuscle = db.prepare(
    `INSERT INTO muscles (user_id, muscle_group_id, slug, name, anatomical_region, description, is_active)
     VALUES (?, ?, ?, ?, ?, ?, 1)`
  );
  const insertProgress = db.prepare(
    `INSERT INTO muscle_progress (user_id, muscle_id, total_xp, current_level, current_rank)
     VALUES (?, ?, 0, 1, 'Ferro')`
  );

  for (const group of MUSCLE_LIBRARY) {
    const gRes = insertGroup.run(userId, group.name, group.description);
    const groupId = Number(gRes.lastInsertRowid);

    for (const muscle of group.muscles) {
      const mRes = insertMuscle.run(
        userId,
        groupId,
        muscle.slug,
        muscle.name,
        muscle.anatomical_region,
        muscle.description
      );
      const muscleId = Number(mRes.lastInsertRowid);
      slugToId.set(muscle.slug, muscleId);
      insertProgress.run(userId, muscleId);
    }
  }

  const insertExercise = db.prepare(
    `INSERT INTO exercises (user_id, name, description, equipment, exercise_type, is_active)
     VALUES (?, ?, ?, ?, ?, 1)`
  );
  const insertExerciseMuscle = db.prepare(
    `INSERT INTO exercise_muscles (exercise_id, muscle_id, contribution_percentage, role)
     VALUES (?, ?, ?, ?)`
  );

  for (const ex of INITIAL_EXERCISES) {
    const exRes = insertExercise.run(
      userId,
      ex.name,
      ex.description,
      ex.equipment,
      ex.exercise_type
    );
    const exerciseId = Number(exRes.lastInsertRowid);
    for (const m of ex.muscles) {
      const muscleId = slugToId.get(m.slug);
      if (muscleId) {
        insertExerciseMuscle.run(exerciseId, muscleId, m.percentage, m.role);
      }
    }
  }
}
