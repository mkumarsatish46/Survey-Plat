import { useState, useEffect } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Loader2, CheckCircle } from "lucide-react";
import { surveyApi, responseApi } from "../lib/services";
import { useAuth } from "../contexts/AuthContext";

export default function TakeSurvey() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  
  const [survey, setSurvey] = useState<any>(null);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, any>>({});
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState(false);
  
  const surveyId = searchParams.get('surveyId');

  useEffect(() => {
    const fetchSurvey = async () => {
      if (!surveyId) {
        setError("No survey ID provided");
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError("");
        
        const surveyData = await surveyApi.getSurvey(surveyId);
        setSurvey(surveyData);
        
        // Check if user has already responded
        try {
          const existingResponse = await responseApi.getMyResponse(surveyId);
          if (existingResponse && existingResponse.status === 'submitted') {
            setSubmitted(true);
            const responseData = Array.isArray(existingResponse) ? existingResponse[0] : existingResponse;
            if (responseData && responseData.answers) {
              setAnswers(responseData.answers.reduce((acc: any, answer: any) => {
                acc[answer.questionId] = answer.value;
                return acc;
              }, {}));
            }
          }
        } catch (err) {
          // No existing response, continue normally
        }
      } catch (err: any) {
        setError(err.message || "Failed to load survey");
      } finally {
        setLoading(false);
      }
    };

    fetchSurvey();
  }, [surveyId]);

  const handleNext = () => {
    if (currentQuestionIndex < (survey?.questions?.length || 0) - 1) {
      setCurrentQuestionIndex(currentQuestionIndex + 1);
    }
  };

  const handlePrevious = () => {
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex(currentQuestionIndex - 1);
    }
  };

  const handleAnswerChange = (questionId: string, value: any) => {
    setAnswers({ ...answers, [questionId]: value });
  };

  const handleSaveDraft = async () => {
    if (!survey) return;

    try {
      const answersArray = Object.entries(answers).map(([questionId, value]) => ({
        questionId,
        value
      }));

      await responseApi.saveDraft({
        surveyId: survey.id,
        answers: answersArray
      });
      
      alert("Draft saved successfully!");
    } catch (err: any) {
      setError(err.message || "Failed to save draft");
    }
  };

  const handleSubmit = async () => {
    if (!survey) return;

    try {
      setSubmitting(true);
      setError("");

      const answersArray = Object.entries(answers).map(([questionId, value]) => ({
        questionId,
        value
      }));

      await responseApi.submitResponse({
        surveyId: survey.id,
        answers: answersArray,
        isAnonymous: survey.settings?.isAnonymous || false
      });

      setSubmitted(true);
    } catch (err: any) {
      setError(err.message || "Failed to submit survey");
    } finally {
      setSubmitting(false);
    }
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
      <div className="max-w-3xl mx-auto">
        <Alert className="border-destructive">
          <AlertDescription className="text-destructive">{error}</AlertDescription>
        </Alert>
        <div className="mt-4">
          <Button onClick={() => navigate('/my-surveys')}>
            Back to Surveys
          </Button>
        </div>
      </div>
    );
  }

  if (submitted) {
    return (
      <div className="max-w-3xl mx-auto space-y-6">
        <Card>
          <CardContent className="pt-6 text-center">
            <CheckCircle className="h-12 w-12 text-green-500 mx-auto mb-4" />
            <h2 className="text-2xl font-bold mb-2">Thank You!</h2>
            <p className="text-muted-foreground mb-6">
              Your survey response has been submitted successfully.
            </p>
            <div className="space-x-2">
              <Button onClick={() => navigate('/my-surveys')}>
                Back to Surveys
              </Button>
              <Button variant="outline" onClick={() => navigate('/dashboard')}>
                Go to Dashboard
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!survey || !survey.questions?.length) {
    return (
      <div className="max-w-3xl mx-auto">
        <Alert>
          <AlertDescription>Survey not found or has no questions.</AlertDescription>
        </Alert>
      </div>
    );
  }

  const currentQuestion = survey.questions[currentQuestionIndex];
  const totalQuestions = survey.questions.length;
  const progress = ((currentQuestionIndex + 1) / totalQuestions) * 100;
  const isLastQuestion = currentQuestionIndex === totalQuestions - 1;

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-foreground">{survey.title}</h1>
        <p className="text-muted-foreground">{survey.description}</p>
      </div>

      {/* Progress Bar */}
      <Card>
        <CardContent className="pt-6">
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span>Progress</span>
              <span>{currentQuestionIndex + 1} of {totalQuestions}</span>
            </div>
            <Progress value={progress} className="w-full" />
          </div>
        </CardContent>
      </Card>

      {/* Question Card */}
      <Card>
        <CardHeader>
          <CardTitle>Question {currentQuestionIndex + 1} of {totalQuestions}</CardTitle>
          <CardDescription>{currentQuestion.question}</CardDescription>
          {currentQuestion.description && (
            <p className="text-sm text-muted-foreground mt-2">
              {currentQuestion.description}
            </p>
          )}
        </CardHeader>
        <CardContent className="space-y-6">
          {currentQuestion.type === "multiple-choice" && (
            <RadioGroup 
              value={answers[currentQuestion.id] || ""} 
              onValueChange={(value) => handleAnswerChange(currentQuestion.id, value)}
              className="space-y-3"
            >
              {currentQuestion.options?.map((option: string, index: number) => (
                <div key={index} className="flex items-center space-x-2">
                  <RadioGroupItem value={option} id={`option-${index}`} />
                  <Label htmlFor={`option-${index}`} className="cursor-pointer">
                    {option}
                  </Label>
                </div>
              ))}
            </RadioGroup>
          )}

          {currentQuestion.type === "rating" && (
            <div className="space-y-4">
              <div className="flex justify-between text-sm text-muted-foreground">
                <span>Poor</span>
                <span>Excellent</span>
              </div>
              <div className="flex justify-center space-x-4">
                {[1, 2, 3, 4, 5].map((num) => (
                  <Button
                    key={num}
                    variant={answers[currentQuestion.id] === num ? "default" : "outline"}
                    className="w-12 h-12 rounded-full"
                    onClick={() => handleAnswerChange(currentQuestion.id, num)}
                  >
                    {num}
                  </Button>
                ))}
              </div>
            </div>
          )}

          {currentQuestion.type === "text" && (
            <Textarea
              placeholder="Type your answer here..."
              value={answers[currentQuestion.id] || ""}
              onChange={(e) => handleAnswerChange(currentQuestion.id, e.target.value)}
              className="min-h-[120px]"
            />
          )}

          {currentQuestion.type === "yes-no" && (
            <RadioGroup 
              value={answers[currentQuestion.id] || ""} 
              onValueChange={(value) => handleAnswerChange(currentQuestion.id, value)}
              className="space-y-3"
            >
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="yes" id="yes" />
                <Label htmlFor="yes" className="cursor-pointer">Yes</Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="no" id="no" />
                <Label htmlFor="no" className="cursor-pointer">No</Label>
              </div>
            </RadioGroup>
          )}
        </CardContent>
      </Card>

      {error && (
        <Alert className="border-destructive">
          <AlertDescription className="text-destructive">{error}</AlertDescription>
        </Alert>
      )}

      {/* Navigation */}
      <div className="flex justify-between">
        <Button 
          variant="outline" 
          onClick={handlePrevious}
          disabled={currentQuestionIndex === 0}
        >
          Previous
        </Button>
        <div className="space-x-2">
          <Button variant="outline" onClick={handleSaveDraft}>
            Save Draft
          </Button>
          {isLastQuestion ? (
            <Button 
              onClick={handleSubmit}
              disabled={submitting}
            >
              {submitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Submitting...
                </>
              ) : (
                "Submit Survey"
              )}
            </Button>
          ) : (
            <Button onClick={handleNext}>
              Next
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}