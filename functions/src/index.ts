import { defineSecret } from "firebase-functions/params";
import { HttpsError, onCall } from "firebase-functions/v2/https";
import OpenAI from "openai";
import { zodTextFormat } from "openai/helpers/zod";
import { z } from "zod";

const openAIKey = defineSecret("OPENAI_API_KEY");

const AssignmentKind = z.enum([
  "test", "quiz", "homework", "project", "lab", "discussion", "reading", "paper", "presentation", "other",
]);
const CourseSubject = z.enum([
  "math", "physics", "chemistry", "biology", "computer-science", "humanities", "language", "social-science", "business", "art", "other",
]);
const AcademicMetadata = z.object({
  assignments: z.array(z.object({
    id: z.string(),
    cleanName: z.string(),
    kind: AssignmentKind,
  })),
  courses: z.array(z.object({
    id: z.string(),
    subject: CourseSubject,
  })),
});

const Input = z.object({
  assignments: z.array(z.object({
    id: z.string().max(240),
    name: z.string().max(200),
    courseName: z.string().max(160),
  })).max(100),
  courses: z.array(z.object({
    id: z.string().max(240),
    name: z.string().max(160),
    code: z.string().max(80),
  })).max(30),
});

export const classifyAcademicMetadata = onCall(
  { region: "us-west1", secrets: [openAIKey], timeoutSeconds: 60, memory: "256MiB" },
  async (request) => {
    if (!request.auth) throw new HttpsError("unauthenticated", "Sign in to Scalar first.");
    const parsed = Input.safeParse(request.data);
    if (!parsed.success) throw new HttpsError("invalid-argument", "Invalid academic metadata request.");
    const openai = new OpenAI({ apiKey: openAIKey.value() });
    const response = await openai.responses.parse({
      model: "gpt-5.6",
      input: [
        {
          role: "system",
          content: "You organize student Canvas metadata. Preserve every input id exactly. Copy each assignment name into cleanName exactly as supplied, without removing, rewriting, correcting, reformatting, or changing any character. AI is used only to classify each assignment and course using the supplied enum values. Any title containing the character sequence 'quiz' anywhere, including concatenated text or typos such as quizmagnetismD and pquiz, is a quiz. Prefer explicit type words in the original title over contextual guesses. Return every supplied item exactly once.",
        },
        { role: "user", content: JSON.stringify(parsed.data) },
      ],
      text: { format: zodTextFormat(AcademicMetadata, "academic_metadata") },
    });
    if (!response.output_parsed) throw new HttpsError("internal", "AI metadata was unavailable.");
    return response.output_parsed;
  },
);
