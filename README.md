# child-welfare-portal
I'll create a comprehensive README.md file for your Child Welfare Portal project.

## README.md

```markdown
# Child Welfare Portal

A comprehensive child welfare management system built with React, TypeScript, Supabase, and Tailwind CSS. This portal helps manage children's welfare programs, track growth metrics, and coordinate between advisors, parents, and administrators.

## 🚀 Features

### Role-Based Dashboards
- **Admin Dashboard**: Full system overview with statistics, user management, and audit logs
- **Advisor Dashboard**: Manage sector records, register children, track measurements
- **Parent Dashboard**: Monitor children's growth, health records, and communicate with advisors

### Core Features
- 📊 **Real-time Dashboard**: Live statistics and charts
- 👤 **User Management**: Advisors, Parents, and Children profiles
- 📈 **Growth Tracking**: Measurements and health monitoring
- 🔔 **Notifications**: Real-time alerts for health status changes
- 🤖 **AI Assistant**: Smart health insights for parents
- 📋 **Audit Logs**: Track system activities
- 🌙 **Dark Mode**: Full dark/light theme support
- 📱 **Responsive Design**: Works on all devices

## 🛠️ Tech Stack

### Frontend
- **React 18** - UI Framework
- **TypeScript** - Type Safety
- **Tailwind CSS** - Styling
- **React Router v6** - Navigation
- **React Hook Form** - Form Management
- **Zod** - Validation
- **React Hot Toast** - Notifications
- **Heroicons & React Icons** - Icons
- **Recharts** - Charts
- **Framer Motion** - Animations

### Backend & Database
- **Supabase** - Backend as a Service
  - PostgreSQL Database
  - Authentication
  - Real-time Subscriptions
  - Row Level Security

### Development Tools
- **Vite** - Build Tool
- **ESLint** - Code Linting
- **PostCSS** - CSS Processing
- **TypeScript** - Type Checking

## 📁 Project Structure

```
child_welfare_portal/
├── src/
│   ├── components/
│   │   ├── Auth/              # Authentication components
│   │   ├── Charts/            # Chart components
│   │   ├── Header/            # Header with notifications
│   │   ├── Modals/            # Modal components
│   │   ├── Sidebar/           # Role-based sidebars
│   │   └── ui/                # Reusable UI components
│   ├── pages/
│   │   ├── admin/             # Admin pages
│   │   │   ├── AdminDashboardHome.tsx
│   │   │   ├── AdminAdvisorList.tsx
│   │   │   ├── AdminParentList.tsx
│   │   │   └── AdminChildRecords.tsx
│   │   └── advisor/           # Advisor pages
│   ├── hooks/
│   │   ├── AuthContext.tsx    # Authentication context
│   │   └── useAuth.tsx        # Auth hook
│   ├── utils/
│   │   ├── supabaseClient.ts  # Supabase configuration
│   │   └── growthLogic.ts     # Growth calculation utilities
│   ├── types/                 # TypeScript interfaces
│   └── layout/                # Layout components
├── public/
├── .env.example
├── package.json
├── tailwind.config.js
├── vite.config.ts
└── README.md
```

## 🚦 Getting Started

### Prerequisites
- Node.js 16+ 
- npm or yarn
- Supabase account

### Installation

1. **Clone the repository**
```bash
git clone https://github.com/yourusername/child-welfare-portal.git
cd child-welfare-portal
```

2. **Install dependencies**
```bash
npm install --legacy-peer-deps
# or
yarn install
```

3. **Set up environment variables**
```bash
cp .env.example .env
```
Update `.env` with your Supabase credentials:
```env
VITE_SUPABASE_URL=your_supabase_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
RESEND_API_KEY=your_resend_api_key
EMAIL_FROM=Child Welfare Portal <notifications@your-domain.com>
APP_URL=https://your-domain.com
```

Email notifications use Resend and are sent after a child or measurement is successfully saved. Keep `RESEND_API_KEY` server-side in Vercel or your hosting provider; do not prefix it with `VITE_`.

4. **Set up Supabase Database**

Run the following SQL in your Supabase SQL editor:

```sql
-- Create profiles table
CREATE TABLE profiles (
  id UUID REFERENCES auth.users PRIMARY KEY,
  full_name TEXT,
  email TEXT,
  phone TEXT,
  role TEXT DEFAULT 'parent',
  status TEXT DEFAULT 'active',
  village TEXT,
  sector TEXT,
  district TEXT,
  nid TEXT,
  gender TEXT,
  dob DATE,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Create children table
CREATE TABLE children (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  parent_id UUID REFERENCES profiles(id),
  full_name TEXT,
  dob DATE,
  gender TEXT,
  village TEXT,
  status TEXT DEFAULT 'active',
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Create measurements table
CREATE TABLE measurements (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  child_id UUID REFERENCES children(id),
  weight DECIMAL,
  height DECIMAL,
  status TEXT,
  notes TEXT,
  recorded_by UUID REFERENCES profiles(id),
  created_at TIMESTAMP DEFAULT NOW()
);

-- Enable Row Level Security
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE children ENABLE ROW LEVEL SECURITY;
ALTER TABLE measurements ENABLE ROW LEVEL SECURITY;

-- Create policies
CREATE POLICY "Users can view their own profile" ON profiles
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users can update their own profile" ON profiles
  FOR UPDATE USING (auth.uid() = id);

-- Enable real-time subscriptions
ALTER PUBLICATION supabase_realtime ADD TABLE profiles;
ALTER PUBLICATION supabase_realtime ADD TABLE children;
ALTER PUBLICATION supabase_realtime ADD TABLE measurements;
```

5. **Start the development server**
```bash
npm run dev
# or
yarn dev
```

6. **Open your browser**
Visit `http://localhost:5173`

## 📦 Build for Production

```bash
npm run build
# or
yarn build
```

## 🚀 Deployment

### Deploy to Vercel

1. Push your code to GitHub
2. Import your repository on Vercel
3. Add environment variables in Vercel dashboard
4. Deploy!

### Deploy to Netlify

1. Push your code to GitHub
2. Import your repository on Netlify
3. Build command: `npm run build`
4. Publish directory: `dist`

## 🔒 Environment Variables

| Variable | Description |
|----------|-------------|
| `VITE_SUPABASE_URL` | Your Supabase project URL |
| `VITE_SUPABASE_ANON_KEY` | Your Supabase anonymous key |

## 👥 User Roles

### Administrator
- Full system access
- Manage users, advisors, parents, children
- View audit logs
- System configuration

### Advisor
- Manage sector records
- Register children
- Record measurements
- Communicate with parents

### Parent
- View children's profiles
- Track growth progress
- Access AI health assistant
- View health records

## 📱 Features Overview

### Dashboard
- Real-time statistics
- Quick action buttons
- Registration overview charts
- Recent activities

### User Management
- Add/Edit/Delete users
- Role-based permissions
- Status management

### Child Management
- Register children
- Track growth measurements
- Health status monitoring
- History tracking

### Reporting
- Export data to CSV
- Growth charts
- Health reports

## 🧪 Testing

```bash
npm run test
# or
yarn test
```

## 🤝 Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## 📝 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 👨‍💻 Author

**Your Name**
- GitHub: [@yourusername](https://github.com/yourusername)
- Email: your.email@example.com

## 🙏 Acknowledgments

- [Supabase](https://supabase.com) for the amazing backend
- [Vite](https://vitejs.dev) for the fast build tool
- [Tailwind CSS](https://tailwindcss.com) for the utility-first CSS
- [React](https://reactjs.org) for the UI framework

## 📞 Support

For support, email support@childwelfare.com or create an issue in the repository.

## 🎯 Roadmap

- [ ] Mobile app with React Native
- [ ] WhatsApp integration for notifications
- [ ] Advanced analytics dashboard
- [ ] Multi-language support
- [ ] Export to PDF reports
- [ ] SMS notifications
- [ ] Biometric authentication
- [ ] Offline mode support

---
Made with ❤️ for child welfare
```

## Alternative: Simplified Version

If you prefer a shorter, simpler README:

```markdown
# Child Welfare Portal

A modern child welfare management system built with React, TypeScript, and Supabase.

## ✨ Quick Start

```bash
# Clone the repo
git clone https://github.com/yourusername/child-welfare-portal.git
cd child-welfare-portal

# Install dependencies
npm install --legacy-peer-deps

# Set up environment
cp .env.example .env
# Add your Supabase credentials

# Start development server
npm run dev
```

## 🔑 Key Features

- 👥 **Role-based access** - Admin, Advisor, Parent dashboards
- 📊 **Real-time dashboards** - Live statistics and charts
- 👶 **Child management** - Register, track, and monitor children
- 📈 **Growth tracking** - Measurements and health monitoring
- 🤖 **AI Assistant** - Smart health insights
- 🌙 **Dark mode** - Full dark/light theme support
- 📱 **Responsive** - Works on all devices

## 🛠️ Tech Stack

- **Frontend**: React 18, TypeScript, Tailwind CSS
- **Backend**: Supabase (PostgreSQL, Auth, Real-time)
- **Tools**: Vite, ESLint, PostCSS

## 📁 Project Structure

```
src/
├── components/    # Reusable components
├── pages/         # Page components
├── hooks/         # Custom hooks
├── utils/         # Utilities
├── types/         # TypeScript interfaces
└── layout/        # Layout components
```

## 🚀 Deployment

### Deploy to Vercel

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/yourusername/child-welfare-portal)

### Deploy to Netlify

[![Deploy to Netlify](https://www.netlify.com/img/deploy/button.svg)](https://app.netlify.com/start/deploy?repository=https://github.com/yourusername/child-welfare-portal)

## 📖 Documentation

- [Supabase Docs](https://supabase.com/docs)
- [React Docs](https://reactjs.org/docs)
- [Tailwind CSS Docs](https://tailwindcss.com/docs)

## 📄 License

MIT

## 👨‍💻 Author

**Your Name**
- GitHub: [@yourusername](https://github.com/yourusername)

---
Made with ❤️
```

Choose the version that best fits your project needs! 🚀