import { useParams } from "react-router-dom";
import GeminiVoiceTest from "../GeminiVoice";

const Session = () => {
  const { id } = useParams<{ id: string }>();
  

  return (
    <GeminiVoiceTest />
  )
}

export default Session