# core/views.py

from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.parsers import MultiPartParser, FormParser
from django.core.files.storage import default_storage
from .inference import predict_and_recommend
import os

class AnalyzeBrainView(APIView):
    # Parser classes tell Django to handle both text data and files
    parser_classes = (MultiPartParser, FormParser)

    def post(self, request, *args, **kwargs):
        try:
            # 1. Get the data sent from the Lovable Frontend
            age = int(request.data.get('age', 25))
            bell_score = int(request.data.get('bell_score', 50))
            nifti_file = request.FILES.get('file')

            if not nifti_file:
                return Response({"error": "No brain scan file uploaded"}, status=400)

            # 2. Save the file temporarily to the 'media' folder
            file_name = default_storage.save(f"uploads/{nifti_file.name}", nifti_file)
            file_path = default_storage.path(file_name)

            # 3. Call your Inference Engine
            result = predict_and_recommend(file_path, age, bell_score)

            # 4. Clean up (Optional: delete the file after processing to save space)
            # os.remove(file_path)

            return Response(result)

        except Exception as e:
            return Response({"error": str(e)}, status=500)