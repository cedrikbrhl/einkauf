# Baut den Kurzbefehl „Auf die Einkaufsliste“. Aufruf: python3 tools/kurzbefehl.py BASIS_URL AUSGABE [fester Zugang nur zum Testen]
import plistlib,sys,uuid
basis,aus,test=sys.argv[1],sys.argv[2],(sys.argv[3:] or [None])[0]
u=lambda:str(uuid.uuid4()).upper()
ZUG,FRAGE,TAG=u(),u(),u()
aus_=lambda i,n:{'OutputUUID':i,'Type':'ActionOutput','OutputName':n}
def text(*t):
    s='';a={}
    for x in t:
        if isinstance(x,str): s+=x
        else: a['{%d, 1}'%len(s)]=x; s+='\ufffc'
    return {'Value':{'string':s,**({'attachmentsByRange':a} if a else {})},'WFSerializationType':'WFTextTokenString'}
D=lambda **k:{'Value':{'WFDictionaryFieldValueItems':[{'WFItemType':1 if isinstance(v,dict) and v['WFSerializationType']=='WFDictionaryFieldValue' else 0,'WFKey':text(n),'WFValue':({'Value':v,'WFSerializationType':'WFDictionaryFieldValue'} if v['WFSerializationType']=='WFDictionaryFieldValue' else v)} for n,v in k.items()]},'WFSerializationType':'WFDictionaryFieldValue'}
act=lambda n,**p:{'WFWorkflowActionIdentifier':'is.workflow.actions.'+n,'WFWorkflowActionParameters':p}
F,Z=aus_(FRAGE,'Nach Eingabe fragen'),aus_(ZUG,'Text')
ANTWORT,NAME,G2,G3=u(),u(),u(),u()
var=lambda i,n:{'Type':'Variable','Variable':{'Value':aus_(i,n),'WFSerializationType':'WFTextTokenAttachment'}}
wenn=lambda g,modus,**k:act('conditional',GroupingIdentifier=g,WFControlFlowMode=modus,**k)
LEER,VOLL=101,100
A=[act('gettext',UUID=ZUG,WFTextActionText=test or ''),
 act('ask',UUID=FRAGE,WFAskActionPrompt='Was braucht ihr?',WFInputType='Text',WFAllowsMultilineText=False),
 wenn(G2,0,WFCondition=VOLL,WFInput=var(FRAGE,'Nach Eingabe fragen')),
 act('format.date',UUID=TAG,WFDateFormatStyle='Custom',WFDateFormat="yyyy-MM-dd'T'HH:mm:ssXXX",WFDate=text({'Type':'CurrentDate'})),
 act('downloadurl',UUID=ANTWORT,WFURL=text(basis+'/briefkasten/',Z,'/post'),WFHTTPMethod='POST',WFHTTPBodyType='JSON',ShowHeaders=False,WFJSONValues=D(fields=D(text=D(stringValue=text(F)),zeit=D(stringValue=text(aus_(TAG,'Formatiertes Datum')))))),
 act('getvalueforkey',UUID=NAME,WFGetDictionaryValueType='Value',WFDictionaryKey='name',WFInput={'Value':aus_(ANTWORT,'Inhalt der URL'),'WFSerializationType':'WFTextTokenAttachment'}),
 wenn(G3,0,WFCondition=LEER,WFInput=var(NAME,'Wörterbuchwert')),
 act('alert',WFAlertActionTitle='Nicht angekommen',WFAlertActionMessage=text('„',F,'“ steht noch nicht auf der Liste. Richte den Kurzbefehl in den Einstellungen von Kauyo neu ein.'),WFAlertActionCancelButtonShown=False),
 wenn(G3,2),wenn(G2,2),act('nothing')]
w={'WFWorkflowMinimumClientVersion':900,'WFWorkflowMinimumClientVersionString':'900','WFWorkflowClientVersion':'2607.1','WFWorkflowIcon':{'WFWorkflowIconStartColor':1337227263,'WFWorkflowIconGlyphNumber':59828},'WFWorkflowInputContentItemClasses':['WFStringContentItem'],'WFWorkflowOutputContentItemClasses':[],'WFWorkflowTypes':['WFWorkflowTypeShowInSearch'],'WFWorkflowHasShortcutInputVariables':False,'WFQuickActionSurfaces':[],'WFWorkflowActions':A,
 'WFWorkflowImportQuestions':[] if test else [{'ActionIndex':0,'Category':'Parameter','ParameterKey':'WFTextActionText','Text':'Füge hier deinen Zugang aus Kauyo ein (Einstellungen, „Vom iPhone eintragen“).','DefaultValue':''}]}
plistlib.dump(w,open(aus,'wb'),fmt=plistlib.FMT_BINARY)
