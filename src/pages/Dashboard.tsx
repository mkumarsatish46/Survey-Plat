import { useState, useEffect } from "react";
import { BarChart3, Users, TrendingUp, Award, Loader2 } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { analyticsApi, surveyApi } from "../lib/services";
import { useAuth } from "../contexts/AuthContext";

export default function Dashboard() {
  const [dashboardData, setDashboardData] = useState<any>(null);
  const [surveys, setSurveys] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const { user } = useAuth();

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        setLoading(true);
        setError("");
        
        // Fetch dashboard analytics
        const [analyticsResponse, surveysResponse] = await Promise.all([
          analyticsApi.getDashboard(),
          surveyApi.getAllSurveys({ limit: 5 })
        ]);
        
        setDashboardData(analyticsResponse);
        setSurveys(Array.isArray(surveysResponse) ? surveysResponse : surveysResponse.data || []);
      } catch (err: any) {
        setError(err.message || "Failed to load dashboard data");
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  if (error) {
    return (
      <Alert className="border-destructive">
        <AlertDescription className="text-destructive">{error}</AlertDescription>
      </Alert>
    );
  }

  const stats = [
    {
      title: "Total Surveys",
      value: dashboardData?.totalSurveys?.toString() || "0",
      change: `${dashboardData?.activeSurveys || 0} active`,
      description: `${dashboardData?.activeSurveys || 0} active, ${(dashboardData?.totalSurveys || 0) - (dashboardData?.activeSurveys || 0)} completed`,
      icon: BarChart3,
    },
    {
      title: "Total Responses",
      value: dashboardData?.totalResponses?.toString() || "0",
      change: `${dashboardData?.averageResponseRate || 0}% avg rate`,
      description: "Across all surveys",
      icon: Users,
    },
    {
      title: "Sentiment Score",
      value: dashboardData?.sentimentBreakdown ? 
        (
          (dashboardData.sentimentBreakdown.positive * 10 + 
           dashboardData.sentimentBreakdown.neutral * 5 + 
           dashboardData.sentimentBreakdown.negative * 1) / 
          (dashboardData.sentimentBreakdown.positive + dashboardData.sentimentBreakdown.neutral + dashboardData.sentimentBreakdown.negative)
        ).toFixed(1) : "0.0",
      change: `${dashboardData?.sentimentBreakdown?.positive || 0}% positive`,
      description: "Overall sentiment",
      icon: TrendingUp,
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-foreground">
          {user?.role === 'admin' ? 'Admin' : user?.role === 'hr_manager' ? 'HR' : 'Employee'} Dashboard
        </h1>
        <p className="text-muted-foreground">
          Welcome back, {user?.firstName} {user?.lastName}
        </p>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-3">
        {stats.map((stat) => (
          <Card key={stat.title}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">{stat.title}</CardTitle>
              <stat.icon className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stat.value}</div>
              <p className="text-xs text-muted-foreground">{stat.description}</p>
              <div className="flex items-center space-x-2 text-sm mt-2">
                <Badge variant="secondary" className="bg-success/10 text-success">
                  {stat.change}
                </Badge>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Recent Activity */}
      {dashboardData?.recentActivity && (
        <Card>
          <CardHeader>
            <CardTitle>Recent Activity</CardTitle>
            <CardDescription>Latest survey activities</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {dashboardData.recentActivity.slice(0, 5).map((activity: any, index: number) => (
                <div key={index} className="flex items-center justify-between py-2 border-b last:border-b-0">
                  <div>
                    <p className="text-sm font-medium">{activity.message}</p>
                    <p className="text-xs text-muted-foreground">by {activity.user}</p>
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {new Date(activity.timestamp).toLocaleDateString()}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Survey Management Table */}
      <Card>
        <CardHeader>
          <CardTitle>Recent Surveys</CardTitle>
          <CardDescription>Overview of recent surveys and their progress</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="grid grid-cols-6 gap-4 text-sm font-medium text-muted-foreground border-b pb-2">
              <div>Survey Name</div>
              <div>Category</div>
              <div>Status</div>
              <div>Responses</div>
              <div>Created</div>
              <div>Actions</div>
            </div>
            {surveys.length > 0 ? (
              surveys.map((survey: any) => (
                <div key={survey.id} className="grid grid-cols-6 gap-4 items-center py-2 text-sm">
                  <div className="font-medium truncate" title={survey.title}>
                    {survey.title}
                  </div>
                  <div className="text-muted-foreground capitalize">
                    {survey.category}
                  </div>
                  <div>
                    <Badge 
                      variant={survey.status === "active" ? "default" : survey.status === "completed" ? "secondary" : "outline"}
                      className={
                        survey.status === "active" 
                          ? "bg-success text-success-foreground" 
                          : survey.status === "completed"
                          ? "bg-muted text-muted-foreground"
                          : ""
                      }
                    >
                      {survey.status}
                    </Badge>
                  </div>
                  <div className="text-muted-foreground">
                    {survey.responseCount || 0}
                  </div>
                  <div className="text-muted-foreground">
                    {new Date(survey.createdAt).toLocaleDateString()}
                  </div>
                  <div>
                    <Button variant="outline" size="sm">
                      View Details
                    </Button>
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                No surveys found. Create your first survey to get started.
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}