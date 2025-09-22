import { useState, useEffect } from "react";
import { Clock, FileText, Calendar, Loader2, Plus } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { surveyApi } from "../lib/services";
import { useAuth } from "../contexts/AuthContext";
import { useNavigate } from "react-router-dom";

export default function MySurveys() {
  const [surveys, setSurveys] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const { user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    const fetchSurveys = async () => {
      try {
        setLoading(true);
        setError("");
        
        // Fetch user's surveys based on role
        let surveysResponse;
        if (user?.role === 'admin' || user?.role === 'hr_manager') {
          // Admins and HR managers see all surveys they created
          surveysResponse = await surveyApi.getMySurveys();
        } else {
          // Employees see surveys assigned to them
          surveysResponse = await surveyApi.getAllSurveys({ 
            limit: 20,
            status: 'active' 
          });
        }
        
        setSurveys(Array.isArray(surveysResponse) ? surveysResponse : surveysResponse.data || []);
      } catch (err: any) {
        setError(err.message || "Failed to load surveys");
      } finally {
        setLoading(false);
      }
    };

    fetchSurveys();
  }, [user]);

  const handleSurveyAction = (survey: any) => {
    if (user?.role === 'admin' || user?.role === 'hr_manager') {
      // Navigate to survey analytics or edit
      navigate(`/analytics?surveyId=${survey.id}`);
    } else {
      // Navigate to take survey
      navigate(`/take-survey?surveyId=${survey.id}`);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case 'active':
        return 'success';
      case 'completed':
        return 'secondary';
      case 'draft':
        return 'outline';
      case 'paused':
        return 'warning';
      default:
        return 'outline';
    }
  };

  const getStatusText = (survey: any) => {
    if (user?.role === 'admin' || user?.role === 'hr_manager') {
      return survey.status;
    }
    // For employees, show different status based on their participation
    return survey.status === 'active' ? 'Available' : survey.status;
  };

  const getActionText = (survey: any) => {
    if (user?.role === 'admin' || user?.role === 'hr_manager') {
      return 'View Analytics';
    }
    return survey.status === 'active' ? 'Take Survey' : 'View Survey';
  };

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

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">
            {user?.role === 'admin' || user?.role === 'hr_manager' ? 'My Surveys' : 'Available Surveys'}
          </h1>
          <p className="text-muted-foreground">
            {user?.role === 'admin' || user?.role === 'hr_manager' 
              ? 'Surveys you have created and are managing.'
              : 'View and complete your assigned surveys.'
            }
          </p>
        </div>
        {(user?.role === 'admin' || user?.role === 'hr_manager') && (
          <Button onClick={() => navigate('/create-survey')}>
            <Plus className="mr-2 h-4 w-4" />
            Create Survey
          </Button>
        )}
      </div>

      <div className="grid gap-4">
        {surveys.length > 0 ? (
          surveys.map((survey) => (
            <Card key={survey.id} className="hover:shadow-md transition-shadow">
              <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-2">
                <div className="space-y-1 flex-1">
                  <CardTitle className="text-lg">{survey.title}</CardTitle>
                  <CardDescription className="text-sm">
                    {survey.description}
                  </CardDescription>
                  <div className="flex items-center space-x-4 text-xs text-muted-foreground">
                    <span>Category: {survey.category}</span>
                    <span>Type: {survey.type}</span>
                    {survey.responseCount !== undefined && (
                      <span>Responses: {survey.responseCount}</span>
                    )}
                  </div>
                </div>
                <Badge 
                  variant={getStatusColor(survey.status) as any}
                  className="ml-2"
                >
                  {getStatusText(survey)}
                </Badge>
              </CardHeader>
              <CardContent className="pt-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-4 text-sm text-muted-foreground">
                    <div className="flex items-center">
                      <Calendar className="mr-1 h-4 w-4" />
                      {survey.schedule?.endDate 
                        ? `Due ${new Date(survey.schedule.endDate).toLocaleDateString()}`
                        : `Created ${new Date(survey.createdAt).toLocaleDateString()}`
                      }
                    </div>
                  </div>
                  <Button 
                    variant={survey.status === 'completed' ? "outline" : "default"}
                    size="sm"
                    onClick={() => handleSurveyAction(survey)}
                  >
                    {getActionText(survey)}
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))
        ) : (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <FileText className="h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold mb-2">No surveys found</h3>
              <p className="text-muted-foreground text-center mb-4">
                {user?.role === 'admin' || user?.role === 'hr_manager'
                  ? "You haven't created any surveys yet. Create your first survey to get started."
                  : "There are no surveys available for you at the moment."
                }
              </p>
              {(user?.role === 'admin' || user?.role === 'hr_manager') && (
                <Button onClick={() => navigate('/create-survey')}>
                  <Plus className="mr-2 h-4 w-4" />
                  Create Your First Survey
                </Button>
              )}
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}