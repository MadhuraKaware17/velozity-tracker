import { Task, User, Priority, Status, TaskComment } from '../types';

export const USERS: User[] = [
  { id: 'u1', name: 'Arjun Sharma',  initials: 'AS', color: '#6366f1' },
  { id: 'u2', name: 'Priya Patel',   initials: 'PP', color: '#ec4899' },
  { id: 'u3', name: 'Rohan Mehta',   initials: 'RM', color: '#14b8a6' },
  { id: 'u4', name: 'Kavya Singh',   initials: 'KS', color: '#f59e0b' },
  { id: 'u5', name: 'Dev Kumar',     initials: 'DK', color: '#8b5cf6' },
  { id: 'u6', name: 'Nisha Jain',    initials: 'NJ', color: '#10b981' },
];

const PRIORITIES: Priority[] = ['critical', 'high', 'medium', 'low'];
const STATUSES: Status[]     = ['todo', 'in-progress', 'in-review', 'done'];

const TASK_TITLES = [
  'Redesign authentication flow','Fix memory leak in dashboard','Add OAuth2 integration',
  'Implement dark mode toggle','Optimize database queries','Write unit tests for API',
  'Update onboarding wizard','Fix mobile navigation bug','Migrate to TypeScript',
  'Add export to CSV feature','Implement search functionality','Performance audit',
  'Update dependencies','Add rate limiting','Design system documentation',
  'Refactor state management','Implement notifications','Add keyboard shortcuts',
  'Fix CORS issues','Build analytics dashboard','API versioning strategy',
  'Load testing setup','CI/CD pipeline update','Add multi-language support',
  'Implement undo/redo','Build report generator','Optimize bundle size',
  'Add error boundaries','Implement caching layer','Security audit',
  'Add drag-and-drop support','Build kanban board','Create timeline view',
  'Implement virtual scrolling','Add real-time updates','Build filter system',
  'URL state management','Add tooltips','Build modal system','Form validation',
  'Add pagination','Infinite scroll','Image optimization','Lazy loading',
  'Add accessibility audit','WCAG compliance','SEO optimization','Sitemap generation',
  'Email templates','Push notifications','Webhook integrations','Audit log system',
  'Role-based access','Team management UI','Billing integration','Usage analytics',
  'Feature flags system','A/B testing setup','Build component library','Storybook setup',
  'Cypress E2E tests','Jest configuration','GraphQL migration','REST API docs',
  'Swagger UI integration','Postman collection','Database schema update','Data migration script',
  'Redis caching','Message queue setup','Microservices split','Docker containerization',
  'Kubernetes config','Monitoring dashboard','Alert system','Log aggregation',
  'SSL certificate renewal','CDN configuration','Backup automation','Disaster recovery plan',
  'GDPR compliance','Cookie consent','Privacy policy update','Terms of service',
  'White-label support','Custom domain setup','Embed widget','Public API release',
  'SDK development','CLI tool','Browser extension','Desktop app',
];

const COMMENTS_POOL = [
  'Looks good, let me review this more carefully.',
  'I think we need to reconsider the approach here.',
  'This is blocking the release, needs urgent attention.',
  'Done from my side, please verify.',
  'Can someone else pick this up? I am overloaded.',
  'Added unit tests. Ready for review.',
  'Found a related issue, created a follow-up ticket.',
  'Design has been approved by the stakeholders.',
];

const TAGS = [
  ['frontend','ui'],['backend','api'],['bug','critical'],['feature','enhancement'],
  ['performance'],['security'],['testing'],['documentation'],['devops','infra'],
  ['design','ux'],['mobile'],['database'],['refactor'],['accessibility'],
];

function rand(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

// Safe local date arithmetic — avoids UTC shift from toISOString
function localDateStr(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function dateOffset(days: number): string {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + days);
  return localDateStr(d);
}

let titleIndex = 0;
function getTitle(): string {
  const base = TASK_TITLES[titleIndex % TASK_TITLES.length];
  const suffix = titleIndex >= TASK_TITLES.length
    ? ` v${Math.floor(titleIndex / TASK_TITLES.length) + 1}` : '';
  titleIndex++;
  return base + suffix;
}

export function generateTasks(count: number = 500): Task[] {
  titleIndex = 0;
  const tasks: Task[] = [];

  for (let i = 0; i < count; i++) {
    const priority = PRIORITIES[rand(0, 3)];
    const status   = STATUSES[rand(0, 3)];

    // Spread due dates: ~15% overdue >7d, ~10% overdue 1-7d, ~5% due today, rest future
    const r = Math.random();
    let dueDateOffset: number;
    if      (r < 0.15) dueDateOffset = rand(-30, -8);   // overdue > 7 days
    else if (r < 0.25) dueDateOffset = rand(-7, -1);    // overdue ≤ 7 days
    else if (r < 0.30) dueDateOffset = 0;               // due today
    else               dueDateOffset = rand(1, 30);     // future - within current/next month

    const dueDate   = dateOffset(dueDateOffset);
    // ~20% of tasks have no start date (edge case)
    const hasStart  = Math.random() > 0.2;
    const startDate = hasStart ? dateOffset(dueDateOffset - rand(3, 14)) : null;

    const estimated = rand(2, 40);
    const progress  = status === 'done'        ? 100
                    : status === 'in-review'   ? rand(70, 95)
                    : status === 'in-progress' ? rand(20, 70)
                    : rand(0, 15);
    const logged = Math.round(estimated * (progress / 100) * (0.8 + Math.random() * 0.4));

    const numComments = rand(0, 3);
    const comments: TaskComment[] = Array.from({ length: numComments }, (_, ci) => ({
      id: `c-${i}-${ci}`,
      authorId: USERS[rand(0, 5)].id,
      text: COMMENTS_POOL[rand(0, COMMENTS_POOL.length - 1)],
      createdAt: dateOffset(-rand(0, 14)),
    }));

    tasks.push({
      id: `task-${i + 1}`,
      title: getTitle(),
      description: `This task involves ${TASK_TITLES[i % TASK_TITLES.length].toLowerCase()}. Requires cross-team coordination and thorough testing before deployment to production.`,
      status,
      priority,
      assigneeId: USERS[rand(0, 5)].id,
      startDate,
      dueDate,
      tags: TAGS[rand(0, TAGS.length - 1)],
      createdAt: dateOffset(-rand(0, 60)),
      comments,
      progress,
      estimatedHours: estimated,
      loggedHours: logged,
    });
  }
  return tasks;
}

export const INITIAL_TASKS = generateTasks(500);
