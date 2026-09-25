export interface Profile {
  id: string;
  name: string;
  roll_number: string;
  total_xp: number;
  current_mission: number;
  created_at: string;
  updated_at: string;
}

export interface Mission {
  id: number;
  order_number: number;
  title: string;
  subtitle: string;
  description: string;
  difficulty: "BEGINNER" | "INTERMEDIATE" | "ADVANCED";
  xp_reward: number;
  pcap_file: string;
  briefing: string;
  objective: string;
  wireshark_guide: string;
  suggested_filter?: string;
  challenge_question: string;
  hints?: string[];
  real_world_debrief?: {
    threat_scenario: string;
    soc_workflow: string;
    mitre_attack: string;
    mitre_technique_id: string;
    tools_used: string[];
    takeaway: string;
  };
  created_at?: string;
}

export interface MissionProgress {
  id: string;
  player_id: string;
  mission_id: number;
  status: "LOCKED" | "UNLOCKED" | "IN_PROGRESS" | "COMPLETED";
  attempts: number;
  hints_used: number;
  score: number;
  started_at?: string;
  completed_at?: string;
  created_at: string;
}

export interface Badge {
  id: string;
  name: string;
  description: string;
  icon: string;
  xp_bonus: number;
}

export interface PlayerBadge {
  id: string;
  player_id: string;
  badge_id: string;
  earned_at: string;
  badge?: Badge;
}

export interface LeaderboardEntry {
  player_id: string;
  name: string;
  roll_number: string;
  total_xp: number;
  current_mission: number;
  missions_completed: number;
  rank: number;
  created_at: string;
}

export interface PlayerLevelInfo {
  level: number;
  title: string;
  currentLevelXp: number;
  nextLevelXp: number;
  progressPercent: number;
}

export function calculatePlayerLevel(totalXp: number): PlayerLevelInfo {
  // Progression thresholds:
  // Level 1: 0 - 249 (Packet Rookie)
  // Level 2: 250 - 549 (Traffic Scout)
  // Level 3: 550 - 899 (Protocol Hunter)
  // Level 4: 900 - 1399 (Network Detective)
  // Level 5: 1400+ (Packet Hunter)
  if (totalXp < 250) {
    return {
      level: 1,
      title: "Packet Rookie",
      currentLevelXp: totalXp,
      nextLevelXp: 250,
      progressPercent: Math.min(100, Math.round((totalXp / 250) * 100)),
    };
  } else if (totalXp < 550) {
    return {
      level: 2,
      title: "Traffic Scout",
      currentLevelXp: totalXp - 250,
      nextLevelXp: 300,
      progressPercent: Math.min(100, Math.round(((totalXp - 250) / 300) * 100)),
    };
  } else if (totalXp < 900) {
    return {
      level: 3,
      title: "Protocol Hunter",
      currentLevelXp: totalXp - 550,
      nextLevelXp: 350,
      progressPercent: Math.min(100, Math.round(((totalXp - 550) / 350) * 100)),
    };
  } else if (totalXp < 1400) {
    return {
      level: 4,
      title: "Network Detective",
      currentLevelXp: totalXp - 900,
      nextLevelXp: 500,
      progressPercent: Math.min(100, Math.round(((totalXp - 900) / 500) * 100)),
    };
  } else {
    return {
      level: 5,
      title: "Packet Hunter",
      currentLevelXp: totalXp,
      nextLevelXp: 2000,
      progressPercent: Math.min(100, Math.round((totalXp / 2000) * 100)),
    };
  }
}
