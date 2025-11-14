import { useEffect, useState, useCallback } from "react";
import { useNavigate, useLoaderData } from "react-router";
import type { Route } from "./+types/home";
import { redirect } from "react-router";
import { getAuthUserFromRequest, getAuthUser } from "../lib/auth";
import Navbar from "../components/navbar";
import { apiClient } from "../lib/api";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts";

export function meta({ }: Route.MetaArgs) {
  return [
    { title: "MediAid Admin" },
    { name: "description", content: "Welcome to MediAid Admin" },
  ];
}

interface UserTotalResponse {
  totalUsers: number;
  breakdown: {
    admins: number;
    instructors: number;
    learners: number;
  };
}

interface ActiveUserResponse {
  totalActiveUsers: number;
  breakdown: {
    admins: number;
    instructors: number;
    learners: number;
  };
}

interface RegistrationTrend {
  date: string;
  total: number;
}

interface RegistrationTrendsResponse {
  startDate: string;
  endDate: string;
  trends: RegistrationTrend[];
}

interface LearnerGrowthResponse {
  currentPeriod: {
    startDate: string;
    endDate: string;
    total: number;
  };
  previousPeriod: {
    startDate: string;
    endDate: string;
    total: number;
  };
  growth: {
    absoluteChange: number;
    growthRate: number;
    growthPercentage: string;
  };
}

interface ArticlePublishingActivityResponse {
  totalArticles: number;
  articlesInPeriod: number;
  articlesEditedInPeriod: number;
  averageArticlesPerDay: number;
  averageArticlesPerWeek: number;
  averageArticlesPerMonth: number;
  dailyActivity: {
    date: string;
    articlesCreated: number;
    articlesEdited: number;
  }[];
  startDate?: string;
  endDate?: string;
}

interface ArticleTrend {
  date: string;
  total: number;
}

interface CourseStatisticsResponse {
  totalCourses: number;
  activeCourses: number;
  inactiveCourses: number;
  totalEnrollments: number;
  completedEnrollments: number;
  inProgressEnrollments: number;
  averageEnrollmentsPerCourse: number;
  completionRate: number;
  averageProgressPercentage: number;
}

interface DailyEnrollmentTrend {
  date: string;
  enrollments: number;
  completions: number;
  completionRate: number;
}

interface EnrollmentTrendSummary {
  totalEnrollmentsInPeriod: number;
  totalCompletionsInPeriod: number;
  averageDailyEnrollments: number;
  averageWeeklyEnrollments: number;
  averageMonthlyEnrollments: number;
  trendDirection: string;
  trendPercentage: number;
  overallCompletionRate: number;
}

interface CourseEnrollmentTrendsResponse {
  dailyTrends: DailyEnrollmentTrend[];
  summary: EnrollmentTrendSummary;
  startDate?: string;
  endDate?: string;
}

export async function loader({ request }: Route.LoaderArgs) {
  const user = getAuthUserFromRequest(request);

  if (!user) {
    const url = new URL(request.url);
    const redirectTo = url.pathname + url.search;
    return redirect(`/sign-in?redirect=${encodeURIComponent(redirectTo)}`);
  }

  const response = await apiClient.get<UserTotalResponse>("/user/total");
  const activeUsersResponse = await apiClient.get<ActiveUserResponse>("/user/active");
  return { userTotals: response.data, activeUsers: activeUsersResponse.data };
}

export default function Home() {
  const navigate = useNavigate();
  const { userTotals, activeUsers } = useLoaderData<typeof loader>();
  
  // Set default date range to last 30 days
  const getDefaultStartDate = () => {
    const date = new Date();
    date.setDate(date.getDate() - 30);
    return date.toISOString().split("T")[0];
  };
  
  const getDefaultEndDate = () => {
    return new Date().toISOString().split("T")[0];
  };

  const [startDate, setStartDate] = useState(getDefaultStartDate());
  const [endDate, setEndDate] = useState(getDefaultEndDate());
  const [trends, setTrends] = useState<RegistrationTrend[]>([]);
  const [growth, setGrowth] = useState<LearnerGrowthResponse | null>(null);
  const [articleStats, setArticleStats] = useState<ArticlePublishingActivityResponse | null>(null);
  const [articleTrends, setArticleTrends] = useState<ArticleTrend[]>([]);
  const [courseStats, setCourseStats] = useState<CourseStatisticsResponse | null>(null);
  const [courseEnrollmentTrends, setCourseEnrollmentTrends] = useState<CourseEnrollmentTrendsResponse | null>(null);
  const [loading, setLoading] = useState(false);

  // Client-side guard as backup
  useEffect(() => {
    const user = getAuthUser();
    if (!user) {
      const currentPath = window.location.pathname + window.location.search;
      navigate(`/sign-in?redirect=${encodeURIComponent(currentPath)}`, { replace: true });
    }
  }, [navigate]);

  const fetchAllStatistics = useCallback(async () => {
    if (!startDate || !endDate) {
      return;
    }

    setLoading(true);
    try {
      const [trendsResponse, growthResponse, articleResponse, courseStatsResponse, courseTrendsResponse] = await Promise.allSettled([
        apiClient.get<RegistrationTrendsResponse>("/learner/registration-trends", {
          params: {
            startDate: new Date(startDate).toISOString(),
            endDate: new Date(endDate).toISOString(),
          },
        }),
        apiClient.get<LearnerGrowthResponse>("/learner/growth", {
          params: {
            startDate: new Date(startDate).toISOString(),
            endDate: new Date(endDate).toISOString(),
          },
        }),
        apiClient.get<ArticlePublishingActivityResponse>("/article/statistics/publishing-activity", {
          params: {
            startDate: new Date(startDate).toISOString(),
            endDate: new Date(endDate).toISOString(),
          },
        }),
        apiClient.get<CourseStatisticsResponse>("/course/statistics", {
          params: {
            startDate: new Date(startDate).toISOString(),
            endDate: new Date(endDate).toISOString(),
          },
        }),
        apiClient.get<CourseEnrollmentTrendsResponse>("/course/statistics/enrollment-trends", {
          params: {
            startDate: new Date(startDate).toISOString(),
            endDate: new Date(endDate).toISOString(),
          },
        }),
      ]);

      // Handle each response
      const trendsData = trendsResponse.status === 'fulfilled' ? trendsResponse.value.data : null;
      const growthData = growthResponse.status === 'fulfilled' ? growthResponse.value.data : null;
      const articleData = articleResponse.status === 'fulfilled' ? articleResponse.value.data : null;
      const courseStatsData = courseStatsResponse.status === 'fulfilled' ? courseStatsResponse.value.data : null;
      const courseTrendsData = courseTrendsResponse.status === 'fulfilled' ? courseTrendsResponse.value.data : null;

      // Log errors for failed requests
      if (trendsResponse.status === 'rejected') {
        console.error("Error fetching learner registration trends:", trendsResponse.reason);
      }
      if (growthResponse.status === 'rejected') {
        console.error("Error fetching learner growth:", growthResponse.reason);
      }
      if (articleResponse.status === 'rejected') {
        console.error("Error fetching article statistics:", articleResponse.reason);
      }
      if (courseStatsResponse.status === 'rejected') {
        console.error("Error fetching course statistics:", courseStatsResponse.reason);
      }
      if (courseTrendsResponse.status === 'rejected') {
        console.error("Error fetching course enrollment trends:", courseTrendsResponse.reason);
      }

      if (trendsData) setTrends(trendsData.trends);
      if (growthData) setGrowth(growthData);
      if (articleData) setArticleStats(articleData);
      if (courseStatsData) setCourseStats(courseStatsData);

      // Handle course enrollment trends - check for both camelCase and PascalCase
      if (courseTrendsData) {
        console.log("Course enrollment trends response:", courseTrendsData);
        
        // Handle property name variations (camelCase vs PascalCase)
        const dailyTrends = (courseTrendsData as any).dailyTrends || (courseTrendsData as any).DailyTrends || [];
        const summary = (courseTrendsData as any).summary || (courseTrendsData as any).Summary;
        
        if (dailyTrends.length > 0) {
          setCourseEnrollmentTrends({
            dailyTrends: dailyTrends.map((trend: any) => {
            // Handle date - it might be a string, Date object, or DateTime from API
            let dateValue: string;
            const rawDate = trend.date || trend.Date;
            if (!rawDate) {
              dateValue = new Date().toISOString().split("T")[0];
            } else if (typeof rawDate === 'string') {
              // If it's already a string, try to parse and format it
              try {
                dateValue = new Date(rawDate).toISOString().split("T")[0];
              } catch {
                dateValue = rawDate.split("T")[0]; // Fallback to just taking the date part
              }
            } else {
              // If it's a Date object or other format
              dateValue = new Date(rawDate).toISOString().split("T")[0];
            }
            
            return {
              date: dateValue,
              enrollments: trend.enrollments ?? trend.Enrollments ?? 0,
              completions: trend.completions ?? trend.Completions ?? 0,
              completionRate: trend.completionRate ?? trend.CompletionRate ?? 0,
            };
          }),
          summary: summary ? {
              totalEnrollmentsInPeriod: summary.totalEnrollmentsInPeriod ?? summary.TotalEnrollmentsInPeriod ?? 0,
              totalCompletionsInPeriod: summary.totalCompletionsInPeriod ?? summary.TotalCompletionsInPeriod ?? 0,
              averageDailyEnrollments: summary.averageDailyEnrollments ?? summary.AverageDailyEnrollments ?? 0,
              averageWeeklyEnrollments: summary.averageWeeklyEnrollments ?? summary.AverageWeeklyEnrollments ?? 0,
              averageMonthlyEnrollments: summary.averageMonthlyEnrollments ?? summary.AverageMonthlyEnrollments ?? 0,
              trendDirection: summary.trendDirection ?? summary.TrendDirection ?? "",
              trendPercentage: summary.trendPercentage ?? summary.TrendPercentage ?? 0,
              overallCompletionRate: summary.overallCompletionRate ?? summary.OverallCompletionRate ?? 0,
            } : {
              totalEnrollmentsInPeriod: 0,
              totalCompletionsInPeriod: 0,
              averageDailyEnrollments: 0,
              averageWeeklyEnrollments: 0,
              averageMonthlyEnrollments: 0,
              trendDirection: "",
              trendPercentage: 0,
              overallCompletionRate: 0,
            },
          startDate: (courseTrendsData as any).startDate || (courseTrendsData as any).StartDate,
          endDate: (courseTrendsData as any).endDate || (courseTrendsData as any).EndDate,
        });
        } else {
          console.warn("No daily trends found in course enrollment response");
          setCourseEnrollmentTrends(null);
        }
      } else {
        console.warn("Course enrollment trends data not available");
        setCourseEnrollmentTrends(null);
      }
      
      // Transform daily activity to match the trend format
      if (articleData) {
        const trends = (articleData.dailyActivity || []).map(activity => ({
        date: new Date(activity.date).toISOString().split("T")[0],
        total: activity.articlesCreated,
      }));
      setArticleTrends(trends);
      }
    } catch (error) {
      console.error("Error fetching statistics:", error);
      if (error instanceof Error) {
        console.error("Error details:", error.message);
      }
    } finally {
      setLoading(false);
    }
  }, [startDate, endDate]);

  // Fetch data on component mount
  useEffect(() => {
    if (startDate && endDate) {
      fetchAllStatistics();
    }
  }, [fetchAllStatistics]);

  const handleApply = () => {
    if (startDate && endDate) {
      fetchAllStatistics();
    }
  };

  // Format date for display
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", { 
      year: "numeric", 
      month: "short", 
      day: "numeric" 
    });
  };

  const formattedStartDate = startDate ? formatDate(startDate) : "";
  const formattedEndDate = endDate ? formatDate(endDate) : "";

  return (
    <div className="flex min-h-screen overflow-x-hidden">
      <Navbar />
      <main className="flex-1 ml-16 p-8 bg-background">
        <div className="bg-white p-6 rounded-lg border border-gray-200 shadow-2xs mb-6 flex items-center justify-between">
          <h1 className="text-2xl font-semibold"> System Dashboard</h1>
        </div>
        <div className="bg-white p-6 rounded-lg border border-gray-200 shadow-2xs w-fit mb-6">
          <div className="flex gap-4 items-end">
            <div className="w-48">
              <label htmlFor="start-date" className="block text-sm font-medium text-gray-700 mb-2">
                Start Date
              </label>
              <input
                type="date"
                id="start-date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
            <div className="w-48">
              <label htmlFor="end-date" className="block text-sm font-medium text-gray-700 mb-2">
                End Date
              </label>
              <input
                type="date"
                id="end-date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                min={startDate}
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
            <button
              onClick={handleApply}
              disabled={loading || !startDate || !endDate}
              className="px-6 py-2 text-sm font-medium text-white bg-primary-purple hover:bg-secondary-purple rounded-lg transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? "Loading..." : "Apply"}
            </button>
          </div>
        </div>
        <div className="flex gap-4 mb-6 flex-wrap">
          <div className="bg-white p-6 rounded-lg border border-gray-200 shadow-2xs min-w-[200px]">
            <h2 className="text-lg font-semibold mb-2">Total Learners</h2>
            <p className="text-2xl font-bold">{userTotals?.breakdown?.learners?.toLocaleString() ?? "0"}</p>
            <p className="text-xs text-gray-500 mt-2">All time</p>
          </div>
          <div className="bg-white p-6 rounded-lg border border-gray-200 shadow-2xs min-w-[200px]">
            <h2 className="text-lg font-semibold mb-2">Total Active Learners</h2>
            <p className="text-2xl font-bold">{activeUsers?.breakdown?.learners?.toLocaleString() ?? "0"}</p>
            <p className="text-xs text-gray-500 mt-2">Last 24 hours</p>
          </div>
          {growth && (
            <>
              <div className="bg-white p-6 rounded-lg border border-gray-200 shadow-2xs min-w-[200px]">
                <h2 className="text-lg font-semibold mb-2">Growth Rate</h2>
                <p className={`text-2xl font-bold ${growth.growth.growthRate >= 0 ? "text-green-600" : "text-red-600"}`}>
                  {growth.growth.growthPercentage}
                </p>
                <p className="text-sm text-gray-500 mt-1">
                  {growth.growth.absoluteChange >= 0 ? "+" : ""}{growth.growth.absoluteChange} learners
                </p>
                <p className="text-xs text-gray-500 mt-2">
                  {formattedStartDate} - {formattedEndDate}
                </p>
              </div>
              <div className="bg-white p-6 rounded-lg border border-gray-200 shadow-2xs min-w-[200px]">
                <h2 className="text-lg font-semibold mb-2">New Registrations</h2>
                <p className="text-2xl font-bold">{growth.currentPeriod.total.toLocaleString()}</p>
                <p className="text-xs text-gray-500 mt-2">
                  {formattedStartDate} - {formattedEndDate}
                </p>
              </div>
            </>
          )}
        </div>

        {trends.length > 0 && (
          <div className="bg-white p-6 rounded-lg border border-gray-200 shadow-2xs mb-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold">Learner Registration Trends</h2>
              <p className="text-sm text-gray-600">
                {formattedStartDate} - {formattedEndDate}
              </p>
            </div>
            <ResponsiveContainer width="100%" height={400}>
              <LineChart data={trends} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis 
                  dataKey="date" 
                  tick={{ fontSize: 12 }}
                  angle={-45}
                  textAnchor="end"
                  height={80}
                />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip 
                  contentStyle={{ backgroundColor: "#fff", border: "1px solid #e5e7eb", borderRadius: "6px" }}
                />
                <Legend />
                <Line 
                  type="monotone" 
                  dataKey="total" 
                  stroke="#8b5cf6" 
                  strokeWidth={2}
                  name="Registrations"
                  dot={{ r: 4 }}
                  activeDot={{ r: 6 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}

        {/* Article Statistics Section */}
        <div className="flex gap-4 mb-6 flex-wrap">
          <div className="bg-white p-6 rounded-lg border border-gray-200 shadow-2xs min-w-[200px]">
            <h2 className="text-lg font-semibold mb-2">Total Articles</h2>
            <p className="text-2xl font-bold">{articleStats?.totalArticles?.toLocaleString() ?? "0"}</p>
            <p className="text-xs text-gray-500 mt-2">All time</p>
          </div>
          {articleStats && (
            <div className="bg-white p-6 rounded-lg border border-gray-200 shadow-2xs min-w-[200px]">
              <h2 className="text-lg font-semibold mb-2">Articles Published</h2>
              <p className="text-2xl font-bold">{articleStats.articlesInPeriod.toLocaleString()}</p>
              <p className="text-xs text-gray-500 mt-2">
                {formattedStartDate} - {formattedEndDate}
              </p>
            </div>
          )}
          {articleStats && (
            <div className="bg-white p-6 rounded-lg border border-gray-200 shadow-2xs min-w-[200px]">
              <h2 className="text-lg font-semibold mb-2">Articles Edited</h2>
              <p className="text-2xl font-bold">{articleStats.articlesEditedInPeriod.toLocaleString()}</p>
              <p className="text-xs text-gray-500 mt-2">
                {formattedStartDate} - {formattedEndDate}
              </p>
            </div>
          )}
          {articleStats && (
            <div className="bg-white p-6 rounded-lg border border-gray-200 shadow-2xs min-w-[200px]">
              <h2 className="text-lg font-semibold mb-2">Avg. Per Day</h2>
              <p className="text-2xl font-bold">{articleStats.averageArticlesPerDay.toFixed(2)}</p>
              <p className="text-xs text-gray-500 mt-2">
                {formattedStartDate} - {formattedEndDate}
              </p>
            </div>
          )}
        </div>

        {/* Article Trends Graph Section */}
        {articleTrends.length > 0 && (
          <div className="bg-white p-6 rounded-lg border border-gray-200 shadow-2xs mb-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold">Article Publishing Trends</h2>
              <p className="text-sm text-gray-600">
                {formattedStartDate} - {formattedEndDate}
              </p>
            </div>
            <ResponsiveContainer width="100%" height={400}>
              <LineChart data={articleTrends} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis 
                  dataKey="date" 
                  tick={{ fontSize: 12 }}
                  angle={-45}
                  textAnchor="end"
                  height={80}
                />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip 
                  contentStyle={{ backgroundColor: "#fff", border: "1px solid #e5e7eb", borderRadius: "6px" }}
                />
                <Legend />
                <Line 
                  type="monotone" 
                  dataKey="total" 
                  stroke="#10b981" 
                  strokeWidth={2}
                  name="Articles Published"
                  dot={{ r: 4 }}
                  activeDot={{ r: 6 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}

        {/* Course Enrollment Statistics Section */}
        <div className="flex gap-4 mb-6 flex-wrap">
          <div className="bg-white p-6 rounded-lg border border-gray-200 shadow-2xs min-w-[200px]">
            <h2 className="text-lg font-semibold mb-2">Total Courses</h2>
            <p className="text-2xl font-bold">{courseStats?.totalCourses?.toLocaleString() ?? "0"}</p>
            <p className="text-xs text-gray-500 mt-2">All time</p>
          </div>
          <div className="bg-white p-6 rounded-lg border border-gray-200 shadow-2xs min-w-[200px]">
            <h2 className="text-lg font-semibold mb-2">Active Courses</h2>
            <p className="text-2xl font-bold">{courseStats?.activeCourses?.toLocaleString() ?? "0"}</p>
            <p className="text-xs text-gray-500 mt-2">Currently active</p>
          </div>
          <div className="bg-white p-6 rounded-lg border border-gray-200 shadow-2xs min-w-[200px]">
            <h2 className="text-lg font-semibold mb-2">Total Enrollments</h2>
            <p className="text-2xl font-bold">{courseStats?.totalEnrollments?.toLocaleString() ?? "0"}</p>
            <p className="text-xs text-gray-500 mt-2">All time</p>
          </div>
          {courseStats && (
            <div className="bg-white p-6 rounded-lg border border-gray-200 shadow-2xs min-w-[200px]">
              <h2 className="text-lg font-semibold mb-2">Completed</h2>
              <p className="text-2xl font-bold">{courseStats.completedEnrollments.toLocaleString()}</p>
              <p className="text-xs text-gray-500 mt-2">All time</p>
            </div>
          )}
          {courseStats && (
            <div className="bg-white p-6 rounded-lg border border-gray-200 shadow-2xs min-w-[200px]">
              <h2 className="text-lg font-semibold mb-2">In Progress</h2>
              <p className="text-2xl font-bold">{courseStats.inProgressEnrollments.toLocaleString()}</p>
              <p className="text-xs text-gray-500 mt-2">All time</p>
            </div>
          )}
          {courseStats && (
            <div className="bg-white p-6 rounded-lg border border-gray-200 shadow-2xs min-w-[200px]">
              <h2 className="text-lg font-semibold mb-2">Completion Rate</h2>
              <p className="text-2xl font-bold">{courseStats.completionRate.toFixed(1)}%</p>
              <p className="text-xs text-gray-500 mt-2">All time</p>
            </div>
          )}
          {courseStats && (
            <div className="bg-white p-6 rounded-lg border border-gray-200 shadow-2xs min-w-[200px]">
              <h2 className="text-lg font-semibold mb-2">Avg. Per Course</h2>
              <p className="text-2xl font-bold">{courseStats.averageEnrollmentsPerCourse.toFixed(1)}</p>
              <p className="text-xs text-gray-500 mt-2">Enrollments per course</p>
            </div>
          )}
        </div>

        {/* Course Enrollment Trends Graph Section */}
        {courseEnrollmentTrends && courseEnrollmentTrends.dailyTrends.length > 0 && (
          <div className="bg-white p-6 rounded-lg border border-gray-200 shadow-2xs mb-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold">Course Enrollment Trends</h2>
              <div className="flex items-center gap-4">
                {courseEnrollmentTrends.summary && (
                  <div className="flex gap-4 text-sm">
                    <div>
                      <span className="text-gray-600">Total: </span>
                      <span className="font-semibold">{courseEnrollmentTrends.summary.totalEnrollmentsInPeriod.toLocaleString()}</span>
                    </div>
                    <div>
                      <span className="text-gray-600">Avg/Day: </span>
                      <span className="font-semibold">{courseEnrollmentTrends.summary.averageDailyEnrollments.toFixed(1)}</span>
                    </div>
                    <div>
                      <span className="text-gray-600">Completion: </span>
                      <span className="font-semibold">{courseEnrollmentTrends.summary.overallCompletionRate.toFixed(1)}%</span>
                    </div>
                  </div>
                )}
                <p className="text-sm text-gray-600">
                  {formattedStartDate} - {formattedEndDate}
                </p>
              </div>
            </div>
            <ResponsiveContainer width="100%" height={400}>
              <LineChart 
                data={courseEnrollmentTrends.dailyTrends.map(trend => {
                  // Handle date parsing - it might come as string or Date object
                  let dateStr: string;
                  if (typeof trend.date === 'string') {
                    dateStr = new Date(trend.date).toISOString().split("T")[0];
                  } else {
                    dateStr = new Date(trend.date).toISOString().split("T")[0];
                  }
                  return {
                    date: dateStr,
                    enrollments: trend.enrollments || 0,
                    completions: trend.completions || 0,
                  };
                })} 
                margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis 
                  dataKey="date" 
                  tick={{ fontSize: 12 }}
                  angle={-45}
                  textAnchor="end"
                  height={80}
                />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip 
                  contentStyle={{ backgroundColor: "#fff", border: "1px solid #e5e7eb", borderRadius: "6px" }}
                />
                <Legend />
                <Line 
                  type="monotone" 
                  dataKey="enrollments" 
                  stroke="#3b82f6" 
                  strokeWidth={2}
                  name="Enrollments"
                  dot={{ r: 4 }}
                  activeDot={{ r: 6 }}
                />
                <Line 
                  type="monotone" 
                  dataKey="completions" 
                  stroke="#10b981" 
                  strokeWidth={2}
                  name="Completions"
                  dot={{ r: 4 }}
                  activeDot={{ r: 6 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </main>
    </div>
  );
}
