import {
  trainerAudiencesRepository,
  trainerSkillsRepository,
  trainerStreamsRepository,
  trainerTeachingLanguagesRepository,
  trainerTrainingKindsRepository,
  trainersRepository,
} from "@trainerr/dal";
import type { TeachingProfile } from "@trainerr/types";

// The whole step 4 answer (also read by the step 7 preview). Nothing saved -> empty lists, null line.
export async function getTeachingProfile(userId: number): Promise<TeachingProfile> {
  const [skills, audienceTypes, languages, trainingKinds, streams, signatureSpecialization] = await Promise.all([
    trainerSkillsRepository.listForTrainer(userId),
    trainerAudiencesRepository.listForTrainer(userId),
    trainerTeachingLanguagesRepository.listForTrainer(userId),
    trainerTrainingKindsRepository.listForTrainer(userId),
    trainerStreamsRepository.listForTrainer(userId),
    trainersRepository.findSignatureSpecialization(userId),
  ]);
  return {
    skills: skills.map(({ skillId, name, proficiencyLevel }) => ({ skillId, name, proficiencyLevel })),
    audienceTypes,
    languages,
    trainingKinds: trainingKinds,
    streams,
    signatureSpecialization: signatureSpecialization ?? null,
  };
}
