/**
 * AI Training Plan Agent
 *
 * A conversational agent that collects information about a job training
 * scenario through clarifying questions, then generates a structured
 * JSON training plan with steps, objectives, and tasks.
 */

const PHASES = {
  GREETING: "greeting",
  COLLECT_SCENARIO: "collect_scenario",
  COLLECT_AUDIENCE: "collect_audience",
  COLLECT_DURATION: "collect_duration",
  COLLECT_SKILL_LEVEL: "collect_skill_level",
  COLLECT_GOALS: "collect_goals",
  COLLECT_CONSTRAINTS: "collect_constraints",
  CONFIRM: "confirm",
  DONE: "done",
};

class AgentSession {
  constructor() {
    this.phase = PHASES.GREETING;
    this.data = {
      scenario: "",
      audience: "",
      duration: "",
      skillLevel: "",
      goals: "",
      constraints: "",
    };
    this.lastActive = Date.now();
  }

  handleMessage(userMessage) {
    switch (this.phase) {
      case PHASES.GREETING:
        return this._onGreeting(userMessage);
      case PHASES.COLLECT_SCENARIO:
        return this._onScenario(userMessage);
      case PHASES.COLLECT_AUDIENCE:
        return this._onAudience(userMessage);
      case PHASES.COLLECT_DURATION:
        return this._onDuration(userMessage);
      case PHASES.COLLECT_SKILL_LEVEL:
        return this._onSkillLevel(userMessage);
      case PHASES.COLLECT_GOALS:
        return this._onGoals(userMessage);
      case PHASES.COLLECT_CONSTRAINTS:
        return this._onConstraints(userMessage);
      case PHASES.CONFIRM:
        return this._onConfirm(userMessage);
      case PHASES.DONE:
        return this._onDone(userMessage);
      default:
        this.phase = PHASES.GREETING;
        return this._onGreeting(userMessage);
    }
  }

  _onGreeting(userMessage) {
    // Check if the user already included a scenario description
    if (userMessage.length > 20) {
      this.data.scenario = userMessage;
      this.phase = PHASES.COLLECT_AUDIENCE;
      return this._reply(
        `Great, I'd like to build a training plan for: **"${this._truncate(userMessage, 120)}"**\n\n` +
          `Let me ask a few clarifying questions to make the plan as useful as possible.\n\n` +
          `**Who is the target audience?** For example: new hires, mid-level engineers, retail staff, managers, etc.`
      );
    }
    this.phase = PHASES.COLLECT_SCENARIO;
    return this._reply(
      `Welcome! I'm your **Training Plan Agent**. I'll help you create a structured job training plan.\n\n` +
        `**Describe the training scenario** you have in mind. For example:\n` +
        `- "Onboard new customer support agents for a SaaS product"\n` +
        `- "Train warehouse staff on new inventory management system"\n` +
        `- "Upskill junior developers in cloud architecture"\n\n` +
        `What training scenario would you like to plan?`
    );
  }

  _onScenario(userMessage) {
    if (userMessage.length < 5) {
      return this._reply(
        `Could you provide a bit more detail about the training scenario? ` +
          `Even a sentence or two helps me create a better plan.`
      );
    }
    this.data.scenario = userMessage;
    this.phase = PHASES.COLLECT_AUDIENCE;
    return this._reply(
      `Got it! **Who is the target audience** for this training?\n\n` +
        `For example: new hires, experienced staff transitioning roles, managers, interns, etc.`
    );
  }

  _onAudience(userMessage) {
    this.data.audience = userMessage;
    this.phase = PHASES.COLLECT_DURATION;
    return this._reply(
      `**How long should the training program be?**\n\n` +
        `For example: 1 day, 1 week, 2 weeks, 30 days, 3 months, etc.`
    );
  }

  _onDuration(userMessage) {
    this.data.duration = userMessage;
    this.phase = PHASES.COLLECT_SKILL_LEVEL;
    return this._reply(
      `**What is the current skill level** of the trainees in this area?\n\n` +
        `- **Beginner** — No prior experience\n` +
        `- **Intermediate** — Some foundational knowledge\n` +
        `- **Advanced** — Experienced, looking to deepen expertise\n` +
        `- **Mixed** — Varies across the group`
    );
  }

  _onSkillLevel(userMessage) {
    this.data.skillLevel = this._normalizeSkillLevel(userMessage);
    this.phase = PHASES.COLLECT_GOALS;
    return this._reply(
      `**What are the key goals or outcomes** you want from this training?\n\n` +
        `List the top things trainees should be able to do after completing the program.`
    );
  }

  _onGoals(userMessage) {
    this.data.goals = userMessage;
    this.phase = PHASES.COLLECT_CONSTRAINTS;
    return this._reply(
      `**Are there any constraints or special requirements?**\n\n` +
        `For example: budget limits, remote-only, must include hands-on labs, ` +
        `certification required, specific tools/platforms, etc.\n\n` +
        `Type "none" if there are no special constraints.`
    );
  }

  _onConstraints(userMessage) {
    this.data.constraints =
      userMessage.toLowerCase() === "none" ? "" : userMessage;
    this.phase = PHASES.CONFIRM;

    const summary =
      `Here's what I have:\n\n` +
      `| Field | Value |\n|---|---|\n` +
      `| **Scenario** | ${this.data.scenario} |\n` +
      `| **Audience** | ${this.data.audience} |\n` +
      `| **Duration** | ${this.data.duration} |\n` +
      `| **Skill Level** | ${this.data.skillLevel} |\n` +
      `| **Goals** | ${this.data.goals} |\n` +
      `| **Constraints** | ${this.data.constraints || "None"} |\n\n` +
      `Does this look right? Type **"yes"** to generate the training plan, or tell me what to change.`;

    return this._reply(summary);
  }

  _onConfirm(userMessage) {
    const lower = userMessage.toLowerCase().trim();
    if (
      lower === "yes" ||
      lower === "y" ||
      lower === "looks good" ||
      lower === "correct" ||
      lower === "generate" ||
      lower === "go"
    ) {
      this.phase = PHASES.DONE;
      const plan = this._generatePlan();
      return {
        reply:
          `Here is your structured training plan:\n\n` +
          `\`\`\`json\n${JSON.stringify(plan, null, 2)}\n\`\`\`\n\n` +
          `You can copy the JSON above to use in your systems. ` +
          `Type **"new"** to start a fresh training plan, or refine this one by telling me what to change.`,
        plan,
        phase: this.phase,
      };
    }

    // User wants to change something — try to detect what
    return this._handleCorrection(userMessage);
  }

  _onDone(userMessage) {
    const lower = userMessage.toLowerCase().trim();
    if (
      lower === "new" ||
      lower === "start over" ||
      lower === "reset" ||
      lower === "restart"
    ) {
      this.phase = PHASES.GREETING;
      this.data = {
        scenario: "",
        audience: "",
        duration: "",
        skillLevel: "",
        goals: "",
        constraints: "",
      };
      return this._reply(
        `Starting fresh! Describe the new training scenario you'd like to plan.`
      );
    }

    // Allow refinement
    return this._handleCorrection(userMessage);
  }

  _handleCorrection(userMessage) {
    const lower = userMessage.toLowerCase();
    const fields = [
      { keys: ["scenario", "description", "topic"], field: "scenario", label: "scenario" },
      { keys: ["audience", "who", "people", "trainees", "target"], field: "audience", label: "audience" },
      { keys: ["duration", "length", "time", "long", "weeks", "days", "months"], field: "duration", label: "duration" },
      { keys: ["skill", "level", "experience", "beginner", "intermediate", "advanced", "mixed"], field: "skillLevel", label: "skill level" },
      { keys: ["goal", "outcome", "objective", "learn", "able to"], field: "goals", label: "goals" },
      { keys: ["constraint", "requirement", "budget", "remote", "tool", "platform", "certification"], field: "constraints", label: "constraints" },
    ];

    for (const f of fields) {
      if (f.keys.some((k) => lower.includes(k))) {
        // Extract the value after common patterns like "change X to Y"
        const colonIdx = userMessage.indexOf(":");
        const value =
          colonIdx !== -1
            ? userMessage.slice(colonIdx + 1).trim()
            : userMessage;
        this.data[f.field] = value;

        // Regenerate plan if we were in DONE phase
        if (this.phase === PHASES.DONE) {
          const plan = this._generatePlan();
          return {
            reply:
              `Updated the **${f.label}** and regenerated the plan:\n\n` +
              `\`\`\`json\n${JSON.stringify(plan, null, 2)}\n\`\`\`\n\n` +
              `Type **"new"** to start fresh or keep refining.`,
            plan,
            phase: this.phase,
          };
        }

        this.phase = PHASES.CONFIRM;
        return this._reply(
          `Updated **${f.label}**. Type **"yes"** to generate the plan, or make more changes.`
        );
      }
    }

    // Could not detect field — ask
    return this._reply(
      `I'm not sure which part to change. You can say things like:\n` +
        `- "Change duration to 2 weeks"\n` +
        `- "Audience: senior engineers"\n` +
        `- "Add a constraint: must be remote"\n\n` +
        `Or type **"yes"** to generate the plan as-is.`
    );
  }

  // --------------- Plan Generation ---------------

  _generatePlan() {
    const steps = this._buildSteps();
    return {
      trainingPlan: {
        title: this._generateTitle(),
        scenario: this.data.scenario,
        audience: this.data.audience,
        duration: this.data.duration,
        skillLevel: this.data.skillLevel,
        constraints: this.data.constraints || "None",
        objectives: this._generateObjectives(),
        steps,
        assessment: this._generateAssessment(),
        generatedAt: new Date().toISOString(),
      },
    };
  }

  _generateTitle() {
    const scenario = this.data.scenario.toLowerCase();
    const audience = this.data.audience.toLowerCase();

    // Extract a concise title from the scenario
    if (scenario.length <= 60) {
      return this._titleCase(this.data.scenario);
    }
    // Take first sentence or first 60 chars
    const firstSentence = this.data.scenario.split(/[.!?]/)[0];
    return this._titleCase(
      firstSentence.length <= 80
        ? firstSentence
        : firstSentence.slice(0, 77) + "..."
    );
  }

  _generateObjectives() {
    const goals = this.data.goals;
    // Split goals by common delimiters
    const parts = goals
      .split(/[,;\n]|(?:\d+[.)]\s)/)
      .map((s) => s.trim())
      .filter((s) => s.length > 3);

    if (parts.length === 0) {
      return [
        `Understand the fundamentals of ${this._extractTopic()}`,
        `Apply learned skills in practical scenarios`,
        `Demonstrate competency through assessments`,
      ];
    }

    return parts.map((p) => {
      // Ensure each objective starts with a verb
      const first = p.charAt(0).toUpperCase() + p.slice(1);
      return first.endsWith(".") ? first.slice(0, -1) : first;
    });
  }

  _buildSteps() {
    const topic = this._extractTopic();
    const duration = this._parseDuration();
    const level = this.data.skillLevel.toLowerCase();
    const hasConstraints = this.data.constraints.length > 0;

    const steps = [];
    let stepNum = 1;

    // Phase 1: Foundation / Orientation
    steps.push({
      step: stepNum++,
      title: "Orientation & Foundations",
      duration: this._allocateDuration(duration, 0.15),
      objective: `Introduce trainees to the ${topic} context, expectations, and foundational concepts`,
      tasks: [
        {
          id: `${stepNum - 1}.1`,
          description: `Welcome session and overview of ${topic} training program`,
          type: "presentation",
        },
        {
          id: `${stepNum - 1}.2`,
          description: `Assess baseline knowledge through pre-training survey`,
          type: "assessment",
        },
        {
          id: `${stepNum - 1}.3`,
          description: `Review key terminology and core concepts`,
          type: "study",
        },
      ],
    });

    // Phase 2: Core Knowledge
    steps.push({
      step: stepNum++,
      title: "Core Knowledge Building",
      duration: this._allocateDuration(duration, 0.25),
      objective: `Build essential knowledge and understanding of ${topic}`,
      tasks: this._generateCoreTasks(stepNum - 1, topic, level),
    });

    // Phase 3: Guided Practice
    steps.push({
      step: stepNum++,
      title: "Guided Practice",
      duration: this._allocateDuration(duration, 0.25),
      objective: `Apply core concepts through structured exercises and guided scenarios`,
      tasks: [
        {
          id: `${stepNum - 1}.1`,
          description: `Instructor-led walkthrough of real-world ${topic} scenarios`,
          type: "workshop",
        },
        {
          id: `${stepNum - 1}.2`,
          description: `Paired exercises: practice key workflows with a partner`,
          type: "hands-on",
        },
        {
          id: `${stepNum - 1}.3`,
          description: `Group discussion and Q&A on common challenges`,
          type: "discussion",
        },
      ],
    });

    // Phase 4: Independent Application
    steps.push({
      step: stepNum++,
      title: "Independent Application",
      duration: this._allocateDuration(duration, 0.2),
      objective: `Trainees independently apply skills to realistic tasks`,
      tasks: [
        {
          id: `${stepNum - 1}.1`,
          description: `Complete a practical project applying ${topic} skills`,
          type: "project",
        },
        {
          id: `${stepNum - 1}.2`,
          description: `Document key decisions and lessons learned`,
          type: "documentation",
        },
        {
          id: `${stepNum - 1}.3`,
          description: `Peer review: exchange work with another trainee for feedback`,
          type: "review",
        },
      ],
    });

    // Phase 5: Assessment & Wrap-up
    steps.push({
      step: stepNum++,
      title: "Assessment & Certification",
      duration: this._allocateDuration(duration, 0.15),
      objective: `Evaluate trainee competency and close out the training program`,
      tasks: [
        {
          id: `${stepNum - 1}.1`,
          description: `Final assessment: demonstrate proficiency in ${topic}`,
          type: "assessment",
        },
        {
          id: `${stepNum - 1}.2`,
          description: `Collect trainee feedback via post-training survey`,
          type: "survey",
        },
        {
          id: `${stepNum - 1}.3`,
          description: `Distribute completion certificates and follow-up resources`,
          type: "administrative",
        },
      ],
    });

    return steps;
  }

  _generateCoreTasks(stepNum, topic, level) {
    const tasks = [];

    if (level === "beginner" || level === "mixed") {
      tasks.push({
        id: `${stepNum}.1`,
        description: `Introduction to fundamental principles of ${topic}`,
        type: "lecture",
      });
      tasks.push({
        id: `${stepNum}.2`,
        description: `Step-by-step demonstration of essential workflows`,
        type: "demonstration",
      });
      tasks.push({
        id: `${stepNum}.3`,
        description: `Hands-on exercise: complete a basic ${topic} task with guidance`,
        type: "hands-on",
      });
    } else if (level === "intermediate") {
      tasks.push({
        id: `${stepNum}.1`,
        description: `Review of core ${topic} concepts and identify knowledge gaps`,
        type: "review",
      });
      tasks.push({
        id: `${stepNum}.2`,
        description: `Deep dive into advanced workflows and best practices`,
        type: "workshop",
      });
      tasks.push({
        id: `${stepNum}.3`,
        description: `Case study analysis of real-world ${topic} implementations`,
        type: "case-study",
      });
    } else {
      tasks.push({
        id: `${stepNum}.1`,
        description: `Expert-level analysis of ${topic} patterns and anti-patterns`,
        type: "seminar",
      });
      tasks.push({
        id: `${stepNum}.2`,
        description: `Architecture and design review of complex ${topic} systems`,
        type: "workshop",
      });
      tasks.push({
        id: `${stepNum}.3`,
        description: `Develop and present a strategy for ${topic} optimization`,
        type: "project",
      });
    }

    return tasks;
  }

  _generateAssessment() {
    return {
      method: "Multi-point evaluation",
      components: [
        { type: "Pre-training survey", weight: "10%", timing: "Start of program" },
        { type: "Hands-on exercises", weight: "30%", timing: "During guided practice" },
        { type: "Independent project", weight: "40%", timing: "Application phase" },
        { type: "Final assessment", weight: "20%", timing: "End of program" },
      ],
      passingScore: "70%",
    };
  }

  // --------------- Helpers ---------------

  _extractTopic() {
    // Pull a concise topic from the scenario
    const s = this.data.scenario;
    // Remove common filler words
    const cleaned = s
      .replace(
        /\b(i want to|i need to|we need to|please|help me|create a|build a|design a|train|training for|training on)\b/gi,
        ""
      )
      .trim();
    if (cleaned.length > 3 && cleaned.length <= 80) {
      return cleaned;
    }
    // Fall back to first 60 chars
    return s.slice(0, 60).trim();
  }

  _parseDuration() {
    const d = this.data.duration.toLowerCase();
    const num = parseFloat(d) || 1;

    if (d.includes("day")) return { value: num, unit: "days" };
    if (d.includes("week")) return { value: num, unit: "weeks" };
    if (d.includes("month")) return { value: num, unit: "months" };
    if (d.includes("hour")) return { value: num, unit: "hours" };

    // Default guess
    return { value: num, unit: "weeks" };
  }

  _allocateDuration(duration, fraction) {
    const amount = Math.max(0.5, +(duration.value * fraction).toFixed(1));
    // Readable label
    if (amount === 1) {
      return `${amount} ${duration.unit.replace(/s$/, "")}`;
    }
    return `${amount} ${duration.unit}`;
  }

  _normalizeSkillLevel(input) {
    const lower = input.toLowerCase();
    if (lower.includes("begin") || lower.includes("none") || lower.includes("no exp"))
      return "Beginner";
    if (lower.includes("inter") || lower.includes("some"))
      return "Intermediate";
    if (lower.includes("adv") || lower.includes("expert") || lower.includes("senior"))
      return "Advanced";
    if (lower.includes("mix") || lower.includes("var"))
      return "Mixed";
    // Default: use their exact input
    return input.charAt(0).toUpperCase() + input.slice(1);
  }

  _titleCase(str) {
    return str.replace(/\b\w/g, (c) => c.toUpperCase());
  }

  _truncate(str, len) {
    return str.length > len ? str.slice(0, len - 3) + "..." : str;
  }

  _reply(text) {
    return { reply: text, plan: null, phase: this.phase };
  }
}

module.exports = { AgentSession, PHASES };
