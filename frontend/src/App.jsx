import { analyzeEmergencyAudio } from "./azureAI";
import { storage } from "./firebase";
import { ref, uploadBytes } from "firebase/storage";

import RiskBadge from "./components/RiskBadge";



import { useState, useRef, useEffect } from "react";




function App() {
 

  // Load saved emergency state from localStorage on mount
  useEffect(() => {
  const savedData = localStorage.getItem("emergencyData");

  if (savedData) {
    const parsedData = JSON.parse(savedData);

    setIsEmergency(parsedData.isEmergency);
    setEmergencyTime(parsedData.time);
    setLocation(parsedData.location);
  }
}, []);

  const [isEmergency, setIsEmergency] = useState(false);
  const [location, setLocation] = useState(null);
  const [error, setError] = useState("");
  const [isRecording, setIsRecording] = useState(false);
  const [audioURL, setAudioURL] = useState(null);
  const [emergencyTime, setEmergencyTime] = useState(null);
  const [aiResult, setAiResult] = useState(null);



  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const aiResultRef = useRef(null);

  function handleEmergency() {
    setIsEmergency(true);

     // 🕒 Timestamp
     const currentTime = new Date().toLocaleString();
  setEmergencyTime(currentTime);

    // 📍 Location
   function getLocation() {
  if (!navigator.geolocation) {
    alert("Geolocation not supported");
    return;
  }

  navigator.geolocation.getCurrentPosition(
    (position) => {
      setLocation({
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
        accuracy: position.coords.accuracy,
      });
    },
    () => {
      alert("Unable to retrieve location");
    }
  );
}
    getLocation();

    // 🎙️ Audio Recording
    //startRecording();   // disabled for Speech SDK testing
    // 💾 Store in localStorage
    const emergencyData = {
  isEmergency: true,
  time: currentTime,
  location: location
};

localStorage.setItem(
  "emergencyData",
  JSON.stringify(emergencyData)
);

analyzeEmergencyAudio().then(setAiResult);
  }

  async function startRecording() {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });

    const mediaRecorder = new MediaRecorder(stream);
    mediaRecorderRef.current = mediaRecorder;
    audioChunksRef.current = [];

    mediaRecorder.ondataavailable = (event) => {
      audioChunksRef.current.push(event.data);
    };

    mediaRecorder.onstop = async () => {
  

  const audioBlob = new Blob(audioChunksRef.current, { type: "audio/wav" });

  const audioURL = URL.createObjectURL(audioBlob);
  setAudioURL(audioURL);

  

  try {
   const result = await analyzeEmergencyAudio();
      setAiResult(result);

  } catch (err) {
    console.error("Azure Speech failed:", err.message);

    setAiResult({
      transcript: "Speech recognition failed (format issue)",
      sentiment: "pending",
      keyPhrases: []
    });
  }
  
};


    mediaRecorder.start();
    setIsRecording(true);

    // ⏱ Stop after 6 seconds
    setTimeout(() => {
      if (mediaRecorder.state !== "inactive") {
        mediaRecorder.stop();
        setIsRecording(false);
      }
    }, 6000);

  } catch (err) {
    setError("Microphone permission denied");
  }
};




     
  

  

  return (
    <div style={{ padding: "40px", textAlign: "center" }}>
      <h1>Personal Safety MVP</h1>

      <p>
        Status:{" "}
        <strong style={{ color: isEmergency ? "red" : "green" }}>
          {isEmergency ? "Emergency Active" : "Safe"}
        </strong>
      </p>

      <div>
         {emergencyTime && (
  <p>
    <strong>Emergency Time:</strong> {emergencyTime}
  </p>
)}
      </div>
      

     
      <button
        onClick={handleEmergency}
        style={{
          backgroundColor: "red",
          color: "white",
          padding: "20px",
          fontSize: "18px",
          border: "none",
          borderRadius: "10px",
          cursor: "pointer",
          marginTop: "20px"
        }}
      >
        EMERGENCY
      </button>

        


      {isRecording && (
        <p style={{ marginTop: "20px", color: "orange" }}>
          🎙️ Recording audio...
        </p>
      )}

      {location && (
  <div>
    <p><strong>Latitude:</strong> {location.latitude}</p>
    <p><strong>Longitude:</strong> {location.longitude}</p>
    <p><strong>Accuracy:</strong> {location.accuracy} meters</p>
  </div>
)}


      <div>
        <RiskBadge level="HIGH" />
        <RiskBadge level="MEDIUM" />
        <RiskBadge level="LOW" />
      </div>


      {audioURL && (
        <div style={{ marginTop: "20px" }}>
          <p><strong>Audio Evidence Recorded:</strong></p>
          <audio controls src={audioURL}></audio>
        </div>
      )}

      {error && (
        <p style={{ color: "red", marginTop: "20px" }}>
          {error}
        </p>
      )}
      
      {/* 🔍 DEBUG: show raw AI result */}

       



      {aiResult && (
  <div style={{ marginTop: "20px" }}>
    <h3>AI Analysis</h3>
    <p><strong>Transcript:</strong> {aiResult.transcript}</p>
    <p><strong>Sentiment:</strong> {aiResult.sentiment}</p>
    <p><strong>Key Phrases:</strong> {aiResult.keyPhrases.join(", ")}</p>
  </div>
)}

    </div>
    
  );
}

export default App;
