require('dotenv').config();
const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({ name: String, email: String, password: String }, { timestamps: true });
const postSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 140 },
  excerpt: { type: String, trim: true, maxlength: 240, default: '' },
  content: { type: String, required: true, trim: true, maxlength: 20000 },
  category: { type: String, trim: true, maxlength: 40, default: 'General' },
  author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  authorName: { type: String, required: true },
  comments: [{ author: mongoose.Schema.Types.ObjectId, authorName: String, text: String }]
}, { timestamps: true });
const User = mongoose.model('User', userSchema);
const Post = mongoose.model('Post', postSchema);

const stories = [
  { title: 'The Everyday Ways Artificial Intelligence Is Changing Our Lives', category: 'Technology', excerpt: 'AI is no longer a distant idea. It is quietly becoming part of ordinary routines.', content: `Artificial intelligence often sounds like something reserved for research labs and science-fiction films. In reality, many of us already use it without thinking twice. It helps sort email, recommend music, translate languages, improve maps and make digital services easier to use.\n\nThe useful question is not whether AI will affect everyday life. It already does. The better question is how thoughtfully we choose to use it. A tool can help us explore an idea or complete a repetitive task, but it cannot replace our responsibility to check facts, protect private information and make the final decision.\n\nLearning the basics makes the technology less mysterious. Start with one tool, understand what it can and cannot do, and treat its output as a starting point rather than unquestionable truth. The future belongs not simply to people who use new tools, but to people who use them with judgement.` },
  { title: 'Learning Beyond the Classroom', category: 'Learning', excerpt: 'Some of the most useful lessons begin when a syllabus ends.', content: `A classroom gives us structure, deadlines and a foundation. But real learning continues when we try something, make mistakes and work out why it failed. A small personal project can teach patience and problem-solving in a way that passive reading cannot.\n\nChoose one skill you want to understand. Break it into a tiny weekly goal. Build something simple, explain what you learned and keep a record of the problems you solved. Do not measure progress only by certificates or hours watched. Measure it by what you can now do without copying someone else.\n\nThe point is not to reject formal education. It is to connect what we study with what we can create. That is where knowledge becomes useful.` },
  { title: 'Small Habits, Noticeable Change', category: 'Life', excerpt: 'A realistic routine is more powerful than an ambitious plan you cannot maintain.', content: `Big changes are attractive because they promise a dramatic fresh start. The problem is that dramatic plans are often difficult to repeat. A small habit, on the other hand, can fit into an ordinary day.\n\nRead a few pages. Take a short walk. Spend twenty focused minutes practising a skill. Prepare tomorrow's first task before going to bed. These actions may look insignificant on their own, but repetition gives them value.\n\nMake the habit easy to begin and specific enough to measure. If you miss a day, return to it instead of turning one missed day into a reason to quit. Consistency is not perfection; it is the decision to begin again.` },
  { title: 'Good Design Makes Complex Things Feel Simple', category: 'Design', excerpt: 'The best interfaces guide people without demanding their attention.', content: `Good design is not decoration added after the important work is finished. It is part of how a product communicates. Clear labels, readable text, consistent spacing and predictable actions help people understand what to do next.\n\nA useful design begins with questions: Who is using this? What are they trying to accomplish? What might confuse them? The answers should shape the layout more than a passing visual trend.\n\nColour and animation can create personality, but they should support the experience rather than compete with it. When a person can complete a task without having to think about the interface, the design is doing its job.` },
  { title: 'Why Writing Helps Us Understand What We Think', category: 'Learning', excerpt: 'Putting an idea into words can reveal what is clear and what still needs work.', content: `An idea can feel complete while it remains inside our head. Writing asks us to give it structure. We have to decide what matters, connect one point to another and notice where our explanation becomes vague.\n\nYou do not need to begin with a perfect essay. Start with a question, describe what you currently believe and add an example. Then read it again as if you were someone encountering the subject for the first time.\n\nWriting is not only a way to share knowledge. It is also a method for developing it. A page of honest, imperfect thoughts can be more useful than waiting endlessly for the perfect sentence.` },
  { title: 'Start Before You Feel Completely Ready', category: 'Life', excerpt: 'Progress often begins with an imperfect first attempt.', content: `It is easy to delay a project until we have the perfect plan, the perfect equipment or complete confidence. Preparation matters, but it can become a comfortable form of avoidance.\n\nA first attempt is supposed to reveal what you do not know. Build the smallest version that works. Show it to someone. Notice what breaks or feels confusing, then improve one thing at a time.\n\nStarting small does not mean thinking small. It means giving an idea a chance to become real. Confidence usually follows evidence: each finished step gives you a clearer picture of what you can do next.` }
];

async function main() {
  if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI is missing from .env');
  await mongoose.connect(process.env.MONGODB_URI);
  const author = await User.findOne().sort({ createdAt: 1 });
  if (!author) throw new Error('Create your account on the blog platform first, then run this command again.');
  let added = 0;
  for (const story of stories) {
    const exists = await Post.findOne({ title: story.title });
    if (exists) continue;
    await Post.create({ ...story, author: author._id, authorName: author.name });
    added++;
  }
  console.log(`${added} sample stories added. Existing stories were left unchanged.`);
}
main().catch(err => { console.error(err.message); process.exitCode = 1; }).finally(async () => { await mongoose.disconnect(); });
