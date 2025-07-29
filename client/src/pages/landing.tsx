import { Button } from "@/components/ui/button";
import { ArrowRight, Sparkles, Palette, Wand2 } from "lucide-react";
import { SignIn } from "@stackframe/stack";

export default function Landing() {
  const handleLogin = () => {
    window.location.href = "/handler/sign-in";
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-yellow-50 via-orange-50 to-red-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900">
      <div className="container mx-auto px-4 py-16">
        {/* Hero Section */}
        <div className="text-center max-w-4xl mx-auto mb-16">
          <div className="flex items-center justify-center mb-6">
            <div className="w-16 h-16 bg-gradient-to-br from-yellow-400 via-orange-400 to-red-400 rounded-3xl flex items-center justify-center shadow-2xl">
              <Sparkles className="h-8 w-8 text-white" />
            </div>
          </div>
          
          <h1 className="text-5xl md:text-7xl font-bold text-gray-900 dark:text-gray-100 mb-6">
            DreamBeesArt
          </h1>
          
          <p className="text-xl md:text-2xl text-gray-600 dark:text-gray-300 mb-8 leading-relaxed">
            Transform your imagination into stunning visual art with AI-powered creativity.
            Upload any image and watch your artistic vision come to life.
          </p>

          <Button
            onClick={handleLogin}
            size="lg"
            className="bg-gradient-to-r from-yellow-400 to-orange-500 hover:from-yellow-500 hover:to-orange-600 text-white px-8 py-4 text-lg font-semibold rounded-2xl shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105"
          >
            Start Creating
            <ArrowRight className="ml-2 h-5 w-5" />
          </Button>
        </div>

        {/* Features Section */}
        <div className="grid md:grid-cols-3 gap-8 max-w-6xl mx-auto">
          <div className="text-center p-8 bg-white/70 dark:bg-gray-800/70 backdrop-blur-sm rounded-3xl shadow-lg">
            <div className="w-16 h-16 bg-gradient-to-br from-blue-400 to-purple-400 rounded-2xl flex items-center justify-center mx-auto mb-6">
              <Palette className="h-8 w-8 text-white" />
            </div>
            <h3 className="text-xl font-bold text-gray-900 dark:text-gray-100 mb-4">
              AI-Powered Art
            </h3>
            <p className="text-gray-600 dark:text-gray-300 leading-relaxed">
              Advanced AI technology transforms your uploaded images into breathtaking artistic masterpieces with just a few words.
            </p>
          </div>

          <div className="text-center p-8 bg-white/70 dark:bg-gray-800/70 backdrop-blur-sm rounded-3xl shadow-lg">
            <div className="w-16 h-16 bg-gradient-to-br from-green-400 to-teal-400 rounded-2xl flex items-center justify-center mx-auto mb-6">
              <Wand2 className="h-8 w-8 text-white" />
            </div>
            <h3 className="text-xl font-bold text-gray-900 dark:text-gray-100 mb-4">
              Instant Magic
            </h3>
            <p className="text-gray-600 dark:text-gray-300 leading-relaxed">
              See your creative vision materialize in seconds. Upload, describe, and watch as AI brings your imagination to life.
            </p>
          </div>

          <div className="text-center p-8 bg-white/70 dark:bg-gray-800/70 backdrop-blur-sm rounded-3xl shadow-lg">
            <div className="w-16 h-16 bg-gradient-to-br from-pink-400 to-rose-400 rounded-2xl flex items-center justify-center mx-auto mb-6">
              <Sparkles className="h-8 w-8 text-white" />
            </div>
            <h3 className="text-xl font-bold text-gray-900 dark:text-gray-100 mb-4">
              Endless Possibilities
            </h3>
            <p className="text-gray-600 dark:text-gray-300 leading-relaxed">
              From subtle enhancements to dramatic transformations, explore unlimited creative possibilities with every upload.
            </p>
          </div>
        </div>

        {/* Call to Action */}
        <div className="text-center mt-16">
          <p className="text-lg text-gray-600 dark:text-gray-300 mb-6">
            Ready to unleash your creativity?
          </p>
          <Button
            onClick={handleLogin}
            variant="outline"
            size="lg"
            className="border-2 border-orange-400 text-orange-600 hover:bg-orange-400 hover:text-white px-8 py-3 rounded-2xl font-semibold transition-all duration-300"
          >
            Get Started Now
          </Button>
        </div>
      </div>
    </div>
  );
}