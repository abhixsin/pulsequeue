class SoundEffects {
  public voiceAnnouncementsEnabled: boolean = false;

  // Web Speech API PA Voice Synthesizer (DISABLED)
  speakHospitalAnnouncement(_ticketNumber: string, _roomName: string) {
    return;
  }

  // Confetti Particle Explosion (DISABLED)
  triggerConfetti() {
    return;
  }

  // Hospital queue call chime (DISABLED)
  playQueueCallChime() {
    return;
  }

  // Emergency Alert pulse sound (DISABLED)
  playEmergencyAlert() {
    return;
  }

  // Success click chime (DISABLED)
  playSuccessChime() {
    return;
  }
}

export const sounds = new SoundEffects();
